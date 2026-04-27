import pytest
from rest_framework.test import APIClient
from fpl_data.models import PremTeam, Gameweek, Fixture


@pytest.fixture
def client():
    return APIClient()


@pytest.fixture
def setup_db(db):
    home = PremTeam.objects.create(
        id=1, name='Arsenal', short_name='ARS',
        strength_overall_home=1300, strength_overall_away=1250,
        strength_attack_home=1350, strength_attack_away=1300,
        strength_defence_home=1250, strength_defence_away=1200,
    )
    away = PremTeam.objects.create(
        id=2, name='Chelsea', short_name='CHE',
        strength_overall_home=1200, strength_overall_away=1150,
        strength_attack_home=1250, strength_attack_away=1200,
        strength_defence_home=1150, strength_defence_away=1100,
    )
    gw = Gameweek.objects.create(id=1, name='Gameweek 1', is_current=True, is_finished=False)
    fixture = Fixture.objects.create(
        id=1, gameweek=gw, home_team=home, away_team=away,
        team_h_difficulty=3, team_a_difficulty=2, finished=False,
    )
    return {'home': home, 'away': away, 'gw': gw, 'fixture': fixture}


class TestFixtureListView:
    def test_returns_fixtures(self, client, setup_db):
        response = client.get('/api/fixtures/')
        assert response.status_code == 200
        assert len(response.json()) == 1

    def test_filters_by_gameweek(self, client, setup_db):
        response = client.get('/api/fixtures/?gameweek=1')
        assert response.status_code == 200
        assert len(response.json()) == 1

    def test_empty_for_unknown_gameweek(self, client, setup_db):
        response = client.get('/api/fixtures/?gameweek=99')
        assert response.status_code == 200
        assert response.json() == []


class TestTeamFixtureCalendarView:
    def test_returns_calendar_for_home_team(self, client, setup_db):
        response = client.get('/api/fixtures/team/1/')
        assert response.status_code == 200
        data = response.json()
        assert len(data) == 1
        assert data[0]['is_home'] is True
        assert data[0]['opponent_short'] == 'CHE'
        assert data[0]['fdr'] == 3

    def test_returns_calendar_for_away_team(self, client, setup_db):
        response = client.get('/api/fixtures/team/2/')
        assert response.status_code == 200
        data = response.json()
        assert len(data) == 1
        assert data[0]['is_home'] is False
        assert data[0]['fdr'] == 2

    def test_404_for_unknown_team(self, client, db):
        response = client.get('/api/fixtures/team/999/')
        assert response.status_code == 404


class TestGameweekViews:
    def test_list_gameweeks(self, client, setup_db):
        response = client.get('/api/gameweeks/')
        assert response.status_code == 200
        assert len(response.json()) == 1

    def test_current_gameweek(self, client, setup_db):
        response = client.get('/api/gameweeks/current/')
        assert response.status_code == 200
        assert response.json()['is_current'] is True

    def test_current_gameweek_404_when_none(self, client, db):
        response = client.get('/api/gameweeks/current/')
        assert response.status_code == 404
