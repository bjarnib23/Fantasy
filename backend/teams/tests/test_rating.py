import pytest
from unittest.mock import patch, MagicMock
from fpl_data.models import Gameweek, PremTeam, Player, Fixture, PlayerHistory
from teams.rating import (
    rate_player, rate_squad, _fixture_score, _form_score,
    _value_score, _balance_score, _captaincy_score, FDR_SCORE,
)


@pytest.fixture
def team(db):
    return PremTeam.objects.create(
        id=1, name='Arsenal', short_name='ARS',
        strength_overall_home=1300, strength_overall_away=1250,
        strength_attack_home=1350, strength_attack_away=1300,
        strength_defence_home=1250, strength_defence_away=1200,
    )


@pytest.fixture
def away_team(db):
    return PremTeam.objects.create(
        id=2, name='Chelsea', short_name='CHE',
        strength_overall_home=1200, strength_overall_away=1150,
        strength_attack_home=1250, strength_attack_away=1200,
        strength_defence_home=1150, strength_defence_away=1100,
    )


@pytest.fixture
def gameweeks(db):
    gws = []
    for i in range(1, 6):
        gws.append(Gameweek.objects.create(id=i, name=f'Gameweek {i}', is_finished=i < 5))
    return gws


@pytest.fixture
def player(db, team):
    return Player.objects.create(
        id=1, first_name='Bukayo', second_name='Saka', web_name='Saka',
        team=team, position=Player.POSITION_MID,
        now_cost=101, total_points=120,
        form=7.5, ict_index=50.0,
        clean_sheets=5, saves=0, bonus=10,
    )


@pytest.fixture
def fixture_gw5(db, gameweeks, team, away_team):
    return Fixture.objects.create(
        id=1, gameweek=gameweeks[4], home_team=team, away_team=away_team,
        team_h_difficulty=2, team_a_difficulty=4, finished=False,
    )


class TestFDRScore:
    def test_fdr_map_covers_all_values(self):
        assert set(FDR_SCORE.keys()) == {1, 2, 3, 4, 5}

    def test_fdr_1_is_best(self):
        assert FDR_SCORE[1] > FDR_SCORE[5]


class TestFixtureScore:
    def test_home_fixture(self, db, player, fixture_gw5):
        score = _fixture_score(player, [5])
        assert score == FDR_SCORE[2]  # team_h_difficulty=2

    def test_no_fixtures_returns_50(self, db, player):
        score = _fixture_score(player, [99])
        assert score == 50.0


class TestFormScore:
    def test_uses_recent_history(self, db, player, gameweeks):
        PlayerHistory.objects.create(player=player, gameweek=gameweeks[0], total_points=8)
        PlayerHistory.objects.create(player=player, gameweek=gameweeks[1], total_points=12)
        score = _form_score(player, [1, 2])
        # avg = (8+12)/2 = 10, score = 10/20*100 = 50
        assert score == 50.0

    def test_falls_back_to_season_form(self, db, player):
        score = _form_score(player, [99])
        assert score == player.form * 10


class TestValueScore:
    def test_value_calculation(self, db, player):
        # total_points=120, now_cost=101 → pts_per_m = 120/10.1 ≈ 11.88
        # capped at 100
        score = _value_score(player)
        assert 0 < score <= 100

    def test_zero_cost_returns_zero(self, db, team):
        p = Player.objects.create(
            id=99, first_name='X', second_name='X', web_name='X',
            team=team, position=Player.POSITION_FWD, now_cost=0, total_points=0,
        )
        assert _value_score(p) == 0.0


class TestBalanceScore:
    def test_uses_history(self, db, player, gameweeks):
        PlayerHistory.objects.create(
            player=player, gameweek=gameweeks[0], clean_sheets=1, saves=3, bonus=2
        )
        score = _balance_score(player, [1])
        assert 0 < score <= 100


class TestCaptaincyScore:
    def test_scales_ict(self, db, player):
        # ict_index=50 → 50/300*100 ≈ 16.7
        score = _captaincy_score(player)
        assert abs(score - 16.7) < 1

    def test_capped_at_100(self, db, team):
        p = Player.objects.create(
            id=98, first_name='X', second_name='X', web_name='X',
            team=team, position=Player.POSITION_MID,
            now_cost=80, total_points=50, ict_index=400.0,
        )
        assert _captaincy_score(p) == 100.0


class TestRatePlayer:
    def test_returns_overall_and_components(self, db, player, fixture_gw5):
        result = rate_player(player, [5], [])
        assert 'overall' in result
        assert 'components' in result
        assert set(result['components'].keys()) == {'fixture', 'form', 'value', 'balance', 'captaincy'}
        assert 0 <= result['overall'] <= 100


class TestRateSquad:
    def test_sorted_descending(self, db, team, away_team, gameweeks, fixture_gw5):
        p1 = Player.objects.create(
            id=10, first_name='A', second_name='A', web_name='A',
            team=team, position=Player.POSITION_MID,
            now_cost=100, total_points=80, form=5.0, ict_index=30.0,
        )
        p2 = Player.objects.create(
            id=11, first_name='B', second_name='B', web_name='B',
            team=away_team, position=Player.POSITION_FWD,
            now_cost=150, total_points=200, form=10.0, ict_index=60.0,
        )
        results = rate_squad([p1, p2], [5], [])
        assert results[0]['overall'] >= results[1]['overall']
