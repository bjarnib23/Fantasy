import pytest
from rest_framework.test import APIClient
from fpl_data.models import PremTeam, Player, Gameweek


@pytest.fixture
def client():
    return APIClient()


@pytest.fixture
def setup_db(db):
    team = PremTeam.objects.create(
        id=1, name='Arsenal', short_name='ARS',
        strength_overall_home=1300, strength_overall_away=1250,
        strength_attack_home=1350, strength_attack_away=1300,
        strength_defence_home=1250, strength_defence_away=1200,
    )
    Gameweek.objects.create(id=1, name='Gameweek 1', is_current=True, is_finished=False)
    p1 = Player.objects.create(
        id=1, first_name='Bukayo', second_name='Saka', web_name='Saka',
        team=team, position=Player.POSITION_MID,
        now_cost=101, total_points=80, form=7.5, ict_index=40.0,
    )
    p2 = Player.objects.create(
        id=2, first_name='Gabriel', second_name='Martinelli', web_name='Martinelli',
        team=team, position=Player.POSITION_FWD,
        now_cost=75, total_points=60, form=5.0, ict_index=30.0,
    )
    return {'team': team, 'players': [p1, p2]}


class TestPlayerListView:
    def test_returns_all_players(self, client, setup_db):
        response = client.get('/api/players/')
        assert response.status_code == 200
        assert len(response.json()) == 2

    def test_filters_by_position(self, client, setup_db):
        response = client.get('/api/players/?position=3')
        assert response.status_code == 200
        data = response.json()
        assert len(data) == 1
        assert data[0]['web_name'] == 'Saka'

    def test_filters_by_team(self, client, setup_db):
        response = client.get('/api/players/?team=1')
        assert response.status_code == 200
        assert len(response.json()) == 2


class TestPlayerDetailView:
    def test_returns_player_with_rating(self, client, setup_db):
        response = client.get('/api/players/1/')
        assert response.status_code == 200
        data = response.json()
        assert data['web_name'] == 'Saka'
        assert 'rating' in data
        assert 'overall' in data['rating']

    def test_404_on_missing_player(self, client, db):
        response = client.get('/api/players/9999/')
        assert response.status_code == 404
