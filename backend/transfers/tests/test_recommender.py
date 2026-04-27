import pytest
from fpl_data.models import Gameweek, PremTeam, Player
from transfers.recommender import recommend_transfers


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
def current_player(db, team):
    return Player.objects.create(
        id=1, first_name='Weak', second_name='Player', web_name='Weak',
        team=team, position=Player.POSITION_MID,
        now_cost=60, total_points=20, form=2.0, ict_index=10.0,
    )


@pytest.fixture
def better_player(db, away_team):
    return Player.objects.create(
        id=2, first_name='Strong', second_name='Player', web_name='Strong',
        team=away_team, position=Player.POSITION_MID,
        now_cost=60, total_points=150, form=9.0, ict_index=55.0,
    )


class TestRecommendTransfers:
    def test_suggests_better_same_position(self, db, current_player, better_player):
        suggestions = recommend_transfers([current_player], budget_remaining=0, upcoming_gw_ids=[], recent_gw_ids=[])
        assert len(suggestions) == 1
        assert suggestions[0]['buy']['player'].id == better_player.id
        assert suggestions[0]['gain'] > 0

    def test_respects_budget(self, db, current_player, away_team):
        expensive = Player.objects.create(
            id=3, first_name='Pricey', second_name='Player', web_name='Pricey',
            team=away_team, position=Player.POSITION_MID,
            now_cost=200, total_points=200, form=10.0, ict_index=60.0,
        )
        # current_player costs 6.0, budget=0 → max_cost=60, expensive costs 20.0 → excluded
        suggestions = recommend_transfers([current_player], budget_remaining=0, upcoming_gw_ids=[], recent_gw_ids=[])
        for s in suggestions:
            assert s['buy']['player'].id != expensive.id

    def test_no_cross_position_suggestions(self, db, team, away_team):
        mid = Player.objects.create(
            id=10, first_name='Mid', second_name='P', web_name='Mid',
            team=team, position=Player.POSITION_MID,
            now_cost=70, total_points=30, form=3.0, ict_index=15.0,
        )
        fwd = Player.objects.create(
            id=11, first_name='Fwd', second_name='P', web_name='Fwd',
            team=away_team, position=Player.POSITION_FWD,
            now_cost=70, total_points=200, form=10.0, ict_index=60.0,
        )
        suggestions = recommend_transfers([mid], budget_remaining=0, upcoming_gw_ids=[], recent_gw_ids=[])
        for s in suggestions:
            assert s['buy']['player'].position == Player.POSITION_MID

    def test_limits_to_max_suggestions(self, db, team, away_team):
        sell_players = []
        for i in range(10):
            p = Player.objects.create(
                id=100 + i, first_name=f'P{i}', second_name='X', web_name=f'P{i}',
                team=team, position=Player.POSITION_DEF,
                now_cost=50, total_points=10, form=1.0, ict_index=5.0,
            )
            sell_players.append(p)
        for i in range(10):
            Player.objects.create(
                id=200 + i, first_name=f'B{i}', second_name='X', web_name=f'B{i}',
                team=away_team, position=Player.POSITION_DEF,
                now_cost=50, total_points=100, form=8.0, ict_index=40.0,
            )
        suggestions = recommend_transfers(sell_players, budget_remaining=0, upcoming_gw_ids=[], recent_gw_ids=[], max_suggestions=3)
        assert len(suggestions) <= 3
