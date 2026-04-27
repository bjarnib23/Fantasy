import pytest
from unittest.mock import patch
from rest_framework.test import APIClient
from fpl_data.models import Gameweek, PremTeam, Player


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
    gw = Gameweek.objects.create(id=1, name='Gameweek 1', is_current=True, is_finished=False)
    player = Player.objects.create(
        id=1, first_name='Bukayo', second_name='Saka', web_name='Saka',
        team=team, position=Player.POSITION_MID,
        now_cost=101, total_points=80, form=7.5, ict_index=40.0,
    )
    return {'team': team, 'gw': gw, 'player': player}


ENTRY_RESPONSE = {
    'id': 123,
    'name': 'My Team',
    'player_first_name': 'John',
    'player_last_name': 'Doe',
    'summary_overall_points': 500,
    'summary_overall_rank': 100000,
}

PICKS_RESPONSE = {
    'picks': [{'element': 1, 'position': 1, 'multiplier': 1, 'is_captain': False}],
    'active_chip': None,
}


class TestTeamView:
    @patch('teams.views.get_entry_picks', return_value=PICKS_RESPONSE)
    @patch('teams.views.get_entry', return_value=ENTRY_RESPONSE)
    def test_returns_team_data(self, mock_entry, mock_picks, client, setup_db):
        response = client.get('/api/team/123/')
        assert response.status_code == 200
        data = response.json()
        assert data['entry']['id'] == 123
        assert 'picks' in data
        assert 'ratings' in data

    @patch('teams.views.get_entry', side_effect=Exception('not found'))
    def test_404_on_invalid_team(self, mock_entry, client, db):
        response = client.get('/api/team/999999/')
        assert response.status_code == 404

    @patch('teams.views.get_entry_picks', side_effect=Exception('no picks'))
    @patch('teams.views.get_entry', return_value=ENTRY_RESPONSE)
    def test_empty_picks_on_fetch_error(self, mock_entry, mock_picks, client, setup_db):
        response = client.get('/api/team/123/')
        assert response.status_code == 200
        assert response.json()['picks'] == []
