import pytest
from fpl_data.models import Gameweek, PremTeam, Player, Fixture, PlayerHistory


@pytest.fixture
def team(db):
    return PremTeam.objects.create(
        id=1,
        name='Arsenal',
        short_name='ARS',
        strength_overall_home=1300,
        strength_overall_away=1250,
        strength_attack_home=1350,
        strength_attack_away=1300,
        strength_defence_home=1250,
        strength_defence_away=1200,
    )


@pytest.fixture
def gameweek(db):
    return Gameweek.objects.create(
        id=1,
        name='Gameweek 1',
        is_current=True,
        is_finished=False,
        average_entry_score=50,
        highest_score=100,
    )


@pytest.fixture
def player(db, team):
    return Player.objects.create(
        id=1,
        first_name='Bukayo',
        second_name='Saka',
        web_name='Saka',
        team=team,
        position=Player.POSITION_MID,
        now_cost=101,
        total_points=80,
        form=7.5,
    )


@pytest.fixture
def fixture(db, gameweek, team):
    away = PremTeam.objects.create(
        id=2, name='Chelsea', short_name='CHE',
        strength_overall_home=1200, strength_overall_away=1150,
        strength_attack_home=1250, strength_attack_away=1200,
        strength_defence_home=1150, strength_defence_away=1100,
    )
    return Fixture.objects.create(
        id=1,
        gameweek=gameweek,
        home_team=team,
        away_team=away,
        team_h_difficulty=2,
        team_a_difficulty=4,
        finished=False,
    )


class TestGameweek:
    def test_str(self, gameweek):
        assert str(gameweek) == 'Gameweek 1'

    def test_defaults(self, gameweek):
        assert gameweek.is_current is True
        assert gameweek.is_finished is False


class TestPremTeam:
    def test_str(self, team):
        assert str(team) == 'Arsenal'


class TestPlayer:
    def test_str(self, player):
        assert str(player) == 'Saka'

    def test_price(self, player):
        assert player.price == 10.1

    def test_position_constants(self):
        assert Player.POSITION_GK == 1
        assert Player.POSITION_DEF == 2
        assert Player.POSITION_MID == 3
        assert Player.POSITION_FWD == 4


class TestFixture:
    def test_fdr_for_home_team(self, fixture, team):
        assert fixture.fdr_for_team(team.id) == 2

    def test_fdr_for_away_team(self, fixture):
        assert fixture.fdr_for_team(2) == 4


class TestPlayerHistory:
    def test_unique_together(self, db, player, gameweek):
        PlayerHistory.objects.create(player=player, gameweek=gameweek, total_points=10)
        from django.db import IntegrityError
        with pytest.raises(IntegrityError):
            PlayerHistory.objects.create(player=player, gameweek=gameweek, total_points=5)
