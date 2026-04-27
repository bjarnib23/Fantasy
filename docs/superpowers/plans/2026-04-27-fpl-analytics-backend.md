# FPL Analytics — Backend Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a Django REST API that fetches FPL data on a cron schedule, stores it in PostgreSQL, and serves team ratings, transfer suggestions, fixture data, and player analytics.

**Architecture:** Hybrid data strategy — a management command (run by cron) fetches all shared FPL data (players, fixtures, teams, gameweeks, player histories) and stores it in PostgreSQL. User-specific data (team picks) is fetched live per request. The rating algorithm runs on-the-fly by joining DB data with live picks.

**Tech Stack:** Python 3.11+, Django 4.2, Django REST Framework, pytest-django, requests, psycopg2-binary, django-cors-headers

---

## File Map

```
backend/
├── manage.py
├── requirements.txt
├── pytest.ini
├── .env.example
├── fplanalytics/
│   ├── settings.py
│   ├── urls.py
│   └── wsgi.py
├── fpl_data/
│   ├── models.py          # Gameweek, PremTeam, Player, Fixture, PlayerHistory
│   ├── fetcher.py         # All FPL API calls + DB sync logic
│   ├── management/commands/sync_fpl.py
│   └── tests/
│       ├── conftest.py
│       ├── test_models.py
│       └── test_fetcher.py
├── teams/
│   ├── views.py           # /api/team/{id}/ and /api/team/{id}/rating/
│   ├── rating.py          # Rating algorithm (fixture, form, value, balance, captaincy)
│   ├── serializers.py
│   ├── urls.py
│   └── tests/
│       ├── test_rating.py
│       └── test_views.py
├── players/
│   ├── views.py           # /api/player/{id}/
│   ├── serializers.py
│   ├── urls.py
│   └── tests/test_views.py
├── transfers/
│   ├── views.py           # /api/team/{id}/transfers/
│   ├── engine.py          # Transfer recommendation logic
│   ├── serializers.py
│   ├── urls.py
│   └── tests/test_engine.py
├── fixtures/
│   ├── views.py           # /api/fixtures/ and /api/gameweek/{id}/
│   ├── serializers.py
│   ├── urls.py
│   └── tests/test_views.py
```

---

## Task 1: Django Project Setup

**Files:**
- Create: `backend/requirements.txt`
- Create: `backend/pytest.ini`
- Create: `backend/.env.example`
- Create: `backend/fplanalytics/settings.py`
- Create: `backend/fplanalytics/urls.py`

- [ ] **Step 1: Create the project directory and install Django**

```bash
mkdir -p /Users/bjarnianton/Projects/Fantasy/backend
cd /Users/bjarnianton/Projects/Fantasy/backend
python3 -m venv venv
source venv/bin/activate
pip install django djangorestframework django-cors-headers requests psycopg2-binary python-dotenv pytest-django pytest
pip freeze > requirements.txt
django-admin startproject fplanalytics .
```

- [ ] **Step 2: Create Django apps**

```bash
python manage.py startapp fpl_data
python manage.py startapp teams
python manage.py startapp players
python manage.py startapp transfers
python manage.py startapp fixtures
mkdir -p fpl_data/management/commands
touch fpl_data/management/__init__.py
touch fpl_data/management/commands/__init__.py
mkdir -p fpl_data/tests teams/tests players/tests transfers/tests fixtures/tests
touch fpl_data/tests/__init__.py teams/tests/__init__.py players/tests/__init__.py transfers/tests/__init__.py fixtures/tests/__init__.py
```

- [ ] **Step 3: Write `.env.example`**

```
DATABASE_URL=postgresql://user:password@localhost:5432/fplanalytics
SECRET_KEY=your-secret-key-here
DEBUG=True
ALLOWED_HOSTS=localhost,127.0.0.1
CORS_ALLOWED_ORIGINS=http://localhost:5173
```

- [ ] **Step 4: Write `fplanalytics/settings.py`**

```python
import os
from pathlib import Path
from dotenv import load_dotenv

load_dotenv()

BASE_DIR = Path(__file__).resolve().parent.parent
SECRET_KEY = os.environ['SECRET_KEY']
DEBUG = os.getenv('DEBUG', 'False') == 'True'
ALLOWED_HOSTS = os.getenv('ALLOWED_HOSTS', 'localhost').split(',')

INSTALLED_APPS = [
    'django.contrib.contenttypes',
    'django.contrib.staticfiles',
    'rest_framework',
    'corsheaders',
    'fpl_data',
    'teams',
    'players',
    'transfers',
    'fixtures',
]

MIDDLEWARE = [
    'corsheaders.middleware.CorsMiddleware',
    'django.middleware.common.CommonMiddleware',
]

ROOT_URLCONF = 'fplanalytics.urls'
WSGI_APPLICATION = 'fplanalytics.wsgi.application'

DATABASES = {
    'default': {
        'ENGINE': 'django.db.backends.postgresql',
        'NAME': os.getenv('DB_NAME', 'fplanalytics'),
        'USER': os.getenv('DB_USER', 'postgres'),
        'PASSWORD': os.getenv('DB_PASSWORD', ''),
        'HOST': os.getenv('DB_HOST', 'localhost'),
        'PORT': os.getenv('DB_PORT', '5432'),
    }
}

CORS_ALLOWED_ORIGINS = os.getenv('CORS_ALLOWED_ORIGINS', 'http://localhost:5173').split(',')

REST_FRAMEWORK = {
    'DEFAULT_RENDERER_CLASSES': ['rest_framework.renderers.JSONRenderer'],
}

STATIC_URL = '/static/'
DEFAULT_AUTO_FIELD = 'django.db.models.BigAutoField'
USE_TZ = True
TIME_ZONE = 'UTC'
```

- [ ] **Step 5: Write `fplanalytics/urls.py`**

```python
from django.urls import path, include

urlpatterns = [
    path('api/', include('teams.urls')),
    path('api/', include('players.urls')),
    path('api/', include('transfers.urls')),
    path('api/', include('fixtures.urls')),
]
```

- [ ] **Step 6: Write `pytest.ini`**

```ini
[pytest]
DJANGO_SETTINGS_MODULE = fplanalytics.settings
python_files = tests/test_*.py
python_classes = Test*
python_functions = test_*
```

- [ ] **Step 7: Copy `.env.example` to `.env` and fill in local values, then verify Django starts**

```bash
cp .env.example .env
# Edit .env with your local DB credentials and a random SECRET_KEY
python manage.py check
```

Expected: `System check identified no issues (0 silenced).`

- [ ] **Step 8: Commit**

```bash
cd /Users/bjarnianton/Projects/Fantasy
git add backend/
git commit -m "feat: django project scaffold with all apps"
```

---

## Task 2: Data Models

**Files:**
- Create: `backend/fpl_data/models.py`
- Create: `backend/fpl_data/tests/conftest.py`
- Create: `backend/fpl_data/tests/test_models.py`

- [ ] **Step 1: Write the failing model tests**

```python
# backend/fpl_data/tests/test_models.py
import pytest
from fpl_data.models import Gameweek, PremTeam, Player, Fixture, PlayerHistory

@pytest.mark.django_db
def test_gameweek_str():
    gw = Gameweek.objects.create(id=32, name="Gameweek 32", is_current=True,
        is_finished=False, average_entry_score=55, highest_score=120)
    assert str(gw) == "Gameweek 32"

@pytest.mark.django_db
def test_prem_team_str():
    team = PremTeam.objects.create(id=1, name="Arsenal", short_name="ARS",
        strength_overall_home=1300, strength_overall_away=1250,
        strength_attack_home=1300, strength_attack_away=1250,
        strength_defence_home=1300, strength_defence_away=1250)
    assert str(team) == "Arsenal"

@pytest.mark.django_db
def test_player_str(prem_team):
    player = Player.objects.create(id=1, first_name="Bukayo", second_name="Saka",
        web_name="Saka", team=prem_team, position=3, now_cost=101,
        total_points=180, form=7.4, selected_by_percent=45.2,
        transfers_in_event=50000, transfers_out_event=20000,
        ict_index=280.5, influence=850.0, creativity=920.0, threat=700.0,
        goals_scored=12, assists=10, clean_sheets=5, bonus=25, minutes=2700,
        goals_conceded=30, saves=0, yellow_cards=2, red_cards=0,
        own_goals=0, penalties_saved=0, penalties_missed=1)
    assert str(player) == "Saka"

@pytest.mark.django_db
def test_fixture_fdr(prem_team, gameweek):
    away_team = PremTeam.objects.create(id=2, name="Brentford", short_name="BRE",
        strength_overall_home=1100, strength_overall_away=1050,
        strength_attack_home=1100, strength_attack_away=1050,
        strength_defence_home=1100, strength_defence_away=1050)
    fixture = Fixture.objects.create(id=1, gameweek=gameweek,
        home_team=prem_team, away_team=away_team,
        team_h_difficulty=4, team_a_difficulty=2,
        finished=False, is_blank=False, is_double=False)
    assert fixture.team_h_difficulty == 4
    assert fixture.team_a_difficulty == 2

@pytest.mark.django_db
def test_player_history_links_player_and_gameweek(prem_team, gameweek):
    player = Player.objects.create(id=2, first_name="Martin", second_name="Odegaard",
        web_name="Odegaard", team=prem_team, position=3, now_cost=85,
        total_points=150, form=6.0, selected_by_percent=30.0,
        transfers_in_event=0, transfers_out_event=0,
        ict_index=200.0, influence=600.0, creativity=700.0, threat=400.0,
        goals_scored=8, assists=10, clean_sheets=6, bonus=15, minutes=2500,
        goals_conceded=25, saves=0, yellow_cards=1, red_cards=0,
        own_goals=0, penalties_saved=0, penalties_missed=0)
    history = PlayerHistory.objects.create(player=player, gameweek=gameweek,
        total_points=12, minutes=90, goals_scored=1, assists=1,
        clean_sheets=1, bonus=3, value=85,
        goals_conceded=0, saves=0, yellow_cards=0, red_cards=0,
        own_goals=0, penalties_saved=0, penalties_missed=0)
    assert history.player == player
    assert history.gameweek == gameweek
```

- [ ] **Step 2: Write the shared test fixtures**

```python
# backend/fpl_data/tests/conftest.py
import pytest
from fpl_data.models import Gameweek, PremTeam

@pytest.fixture
def gameweek(db):
    return Gameweek.objects.create(id=32, name="Gameweek 32", is_current=True,
        is_finished=False, average_entry_score=55, highest_score=120)

@pytest.fixture
def prem_team(db):
    return PremTeam.objects.create(id=1, name="Arsenal", short_name="ARS",
        strength_overall_home=1300, strength_overall_away=1250,
        strength_attack_home=1300, strength_attack_away=1250,
        strength_defence_home=1300, strength_defence_away=1250)
```

- [ ] **Step 3: Run the tests — they should fail with import errors**

```bash
cd /Users/bjarnianton/Projects/Fantasy/backend
source venv/bin/activate
pytest fpl_data/tests/test_models.py -v
```

Expected: `ImportError: cannot import name 'Gameweek' from 'fpl_data.models'`

- [ ] **Step 4: Write `fpl_data/models.py`**

```python
from django.db import models


class Gameweek(models.Model):
    id = models.IntegerField(primary_key=True)
    name = models.CharField(max_length=50)
    deadline_time = models.DateTimeField(null=True, blank=True)
    is_current = models.BooleanField(default=False)
    is_finished = models.BooleanField(default=False)
    average_entry_score = models.IntegerField(default=0)
    highest_score = models.IntegerField(default=0)

    def __str__(self):
        return self.name


class PremTeam(models.Model):
    id = models.IntegerField(primary_key=True)
    name = models.CharField(max_length=100)
    short_name = models.CharField(max_length=10)
    strength_overall_home = models.IntegerField(default=0)
    strength_overall_away = models.IntegerField(default=0)
    strength_attack_home = models.IntegerField(default=0)
    strength_attack_away = models.IntegerField(default=0)
    strength_defence_home = models.IntegerField(default=0)
    strength_defence_away = models.IntegerField(default=0)

    def __str__(self):
        return self.name


class Player(models.Model):
    POSITION_GK = 1
    POSITION_DEF = 2
    POSITION_MID = 3
    POSITION_FWD = 4

    id = models.IntegerField(primary_key=True)
    first_name = models.CharField(max_length=100)
    second_name = models.CharField(max_length=100)
    web_name = models.CharField(max_length=100)
    team = models.ForeignKey(PremTeam, on_delete=models.CASCADE, related_name='players')
    position = models.IntegerField()  # 1=GK, 2=DEF, 3=MID, 4=FWD
    now_cost = models.IntegerField()  # stored as tenths (e.g. 101 = £10.1m)
    total_points = models.IntegerField(default=0)
    form = models.FloatField(default=0.0)
    selected_by_percent = models.FloatField(default=0.0)
    transfers_in_event = models.IntegerField(default=0)
    transfers_out_event = models.IntegerField(default=0)
    ict_index = models.FloatField(default=0.0)
    influence = models.FloatField(default=0.0)
    creativity = models.FloatField(default=0.0)
    threat = models.FloatField(default=0.0)
    goals_scored = models.IntegerField(default=0)
    assists = models.IntegerField(default=0)
    clean_sheets = models.IntegerField(default=0)
    bonus = models.IntegerField(default=0)
    minutes = models.IntegerField(default=0)
    goals_conceded = models.IntegerField(default=0)
    saves = models.IntegerField(default=0)
    yellow_cards = models.IntegerField(default=0)
    red_cards = models.IntegerField(default=0)
    own_goals = models.IntegerField(default=0)
    penalties_saved = models.IntegerField(default=0)
    penalties_missed = models.IntegerField(default=0)

    def __str__(self):
        return self.web_name

    @property
    def price(self):
        return self.now_cost / 10


class Fixture(models.Model):
    id = models.IntegerField(primary_key=True)
    gameweek = models.ForeignKey(Gameweek, on_delete=models.CASCADE, related_name='fixtures')
    home_team = models.ForeignKey(PremTeam, on_delete=models.CASCADE, related_name='home_fixtures')
    away_team = models.ForeignKey(PremTeam, on_delete=models.CASCADE, related_name='away_fixtures')
    team_h_difficulty = models.IntegerField()
    team_a_difficulty = models.IntegerField()
    kickoff_time = models.DateTimeField(null=True, blank=True)
    finished = models.BooleanField(default=False)
    is_blank = models.BooleanField(default=False)
    is_double = models.BooleanField(default=False)

    def fdr_for_team(self, team_id):
        if self.home_team_id == team_id:
            return self.team_h_difficulty
        return self.team_a_difficulty


class PlayerHistory(models.Model):
    player = models.ForeignKey(Player, on_delete=models.CASCADE, related_name='history')
    gameweek = models.ForeignKey(Gameweek, on_delete=models.CASCADE, related_name='player_histories')
    total_points = models.IntegerField(default=0)
    minutes = models.IntegerField(default=0)
    goals_scored = models.IntegerField(default=0)
    assists = models.IntegerField(default=0)
    clean_sheets = models.IntegerField(default=0)
    bonus = models.IntegerField(default=0)
    value = models.IntegerField(default=0)
    goals_conceded = models.IntegerField(default=0)
    saves = models.IntegerField(default=0)
    yellow_cards = models.IntegerField(default=0)
    red_cards = models.IntegerField(default=0)
    own_goals = models.IntegerField(default=0)
    penalties_saved = models.IntegerField(default=0)
    penalties_missed = models.IntegerField(default=0)

    class Meta:
        unique_together = ('player', 'gameweek')
```

- [ ] **Step 5: Run migrations**

```bash
python manage.py makemigrations fpl_data
python manage.py migrate
```

Expected: `Applying fpl_data.0001_initial... OK`

- [ ] **Step 6: Run tests — all should pass**

```bash
pytest fpl_data/tests/test_models.py -v
```

Expected: `5 passed`

- [ ] **Step 7: Commit**

```bash
cd /Users/bjarnianton/Projects/Fantasy
git add backend/
git commit -m "feat: fpl_data models with migrations"
```

---

## Task 3: FPL API Fetcher + Cron Command

**Files:**
- Create: `backend/fpl_data/fetcher.py`
- Create: `backend/fpl_data/management/commands/sync_fpl.py`
- Create: `backend/fpl_data/tests/test_fetcher.py`

- [ ] **Step 1: Write failing fetcher tests**

```python
# backend/fpl_data/tests/test_fetcher.py
import pytest
from unittest.mock import patch, MagicMock
from fpl_data.fetcher import (
    fetch_bootstrap, fetch_fixtures, fetch_player_history,
    sync_gameweeks, sync_prem_teams, sync_players, sync_fixtures, sync_player_histories,
)
from fpl_data.models import Gameweek, PremTeam, Player, Fixture, PlayerHistory

MOCK_BOOTSTRAP = {
    'events': [{'id': 1, 'name': 'Gameweek 1', 'deadline_time': '2024-08-16T17:30:00Z',
                 'is_current': False, 'is_finished': True, 'average_entry_score': 55, 'highest_score': 120},
               {'id': 32, 'name': 'Gameweek 32', 'deadline_time': '2025-04-18T17:30:00Z',
                 'is_current': True, 'is_finished': False, 'average_entry_score': 0, 'highest_score': 0}],
    'teams': [{'id': 1, 'name': 'Arsenal', 'short_name': 'ARS',
               'strength_overall_home': 1300, 'strength_overall_away': 1250,
               'strength_attack_home': 1300, 'strength_attack_away': 1250,
               'strength_defence_home': 1300, 'strength_defence_away': 1250}],
    'elements': [{'id': 1, 'first_name': 'Bukayo', 'second_name': 'Saka', 'web_name': 'Saka',
                   'team': 1, 'element_type': 3, 'now_cost': 101, 'total_points': 180,
                   'form': '7.4', 'selected_by_percent': '45.2',
                   'transfers_in_event': 50000, 'transfers_out_event': 20000,
                   'ict_index': '280.5', 'influence': '850.0', 'creativity': '920.0', 'threat': '700.0',
                   'goals_scored': 12, 'assists': 10, 'clean_sheets': 5, 'bonus': 25, 'minutes': 2700,
                   'goals_conceded': 30, 'saves': 0, 'yellow_cards': 2, 'red_cards': 0,
                   'own_goals': 0, 'penalties_saved': 0, 'penalties_missed': 1}],
}

MOCK_FIXTURES = [
    {'id': 1, 'event': 32, 'team_h': 1, 'team_a': 2,
     'team_h_difficulty': 3, 'team_a_difficulty': 4,
     'kickoff_time': '2025-04-19T14:00:00Z', 'finished': False},
]

MOCK_PLAYER_HISTORY = {
    'history': [
        {'round': 31, 'total_points': 12, 'minutes': 90, 'goals_scored': 1,
         'assists': 1, 'clean_sheets': 1, 'bonus': 3, 'value': 101,
         'goals_conceded': 0, 'saves': 0, 'yellow_cards': 0, 'red_cards': 0,
         'own_goals': 0, 'penalties_saved': 0, 'penalties_missed': 0},
    ]
}


@patch('fpl_data.fetcher.requests.get')
def test_fetch_bootstrap_returns_json(mock_get):
    mock_response = MagicMock()
    mock_response.json.return_value = MOCK_BOOTSTRAP
    mock_get.return_value = mock_response
    result = fetch_bootstrap()
    assert 'events' in result
    assert 'elements' in result


@pytest.mark.django_db
def test_sync_gameweeks():
    sync_gameweeks(MOCK_BOOTSTRAP)
    assert Gameweek.objects.count() == 2
    assert Gameweek.objects.get(id=32).is_current is True


@pytest.mark.django_db
def test_sync_prem_teams():
    sync_prem_teams(MOCK_BOOTSTRAP)
    assert PremTeam.objects.get(id=1).short_name == 'ARS'


@pytest.mark.django_db
def test_sync_players():
    sync_prem_teams(MOCK_BOOTSTRAP)
    sync_players(MOCK_BOOTSTRAP)
    player = Player.objects.get(id=1)
    assert player.web_name == 'Saka'
    assert player.position == 3
    assert player.form == 7.4


@pytest.mark.django_db
def test_sync_fixtures_sets_is_double():
    sync_gameweeks(MOCK_BOOTSTRAP)
    sync_prem_teams(MOCK_BOOTSTRAP)
    PremTeam.objects.create(id=2, name='Brentford', short_name='BRE',
        strength_overall_home=1100, strength_overall_away=1050,
        strength_attack_home=1100, strength_attack_away=1050,
        strength_defence_home=1100, strength_defence_away=1050)
    double_fixtures = [
        {'id': 1, 'event': 32, 'team_h': 1, 'team_a': 2,
         'team_h_difficulty': 3, 'team_a_difficulty': 4,
         'kickoff_time': None, 'finished': False},
        {'id': 2, 'event': 32, 'team_h': 1, 'team_a': 2,
         'team_h_difficulty': 3, 'team_a_difficulty': 4,
         'kickoff_time': None, 'finished': False},
    ]
    sync_fixtures(double_fixtures)
    assert Fixture.objects.filter(gameweek_id=32).first().is_double is True
```

- [ ] **Step 2: Run tests to confirm they fail**

```bash
pytest fpl_data/tests/test_fetcher.py -v
```

Expected: `ImportError` or `ModuleNotFoundError`

- [ ] **Step 3: Write `fpl_data/fetcher.py`**

```python
import requests
from django.db import transaction

BASE_URL = "https://fantasy.premierleague.com/api"


def fetch_bootstrap():
    r = requests.get(f"{BASE_URL}/bootstrap-static/")
    r.raise_for_status()
    return r.json()


def fetch_fixtures():
    r = requests.get(f"{BASE_URL}/fixtures/")
    r.raise_for_status()
    return r.json()


def fetch_player_history(player_id):
    r = requests.get(f"{BASE_URL}/element-summary/{player_id}/")
    r.raise_for_status()
    return r.json()


def fetch_team(team_id):
    r = requests.get(f"{BASE_URL}/entry/{team_id}/")
    r.raise_for_status()
    return r.json()


def fetch_team_picks(team_id, gw):
    r = requests.get(f"{BASE_URL}/entry/{team_id}/event/{gw}/picks/")
    r.raise_for_status()
    return r.json()


@transaction.atomic
def sync_gameweeks(data):
    from fpl_data.models import Gameweek
    for event in data['events']:
        Gameweek.objects.update_or_create(
            id=event['id'],
            defaults={
                'name': event['name'],
                'deadline_time': event['deadline_time'],
                'is_current': event['is_current'],
                'is_finished': event['is_finished'],
                'average_entry_score': event.get('average_entry_score') or 0,
                'highest_score': event.get('highest_score') or 0,
            }
        )


@transaction.atomic
def sync_prem_teams(data):
    from fpl_data.models import PremTeam
    for team in data['teams']:
        PremTeam.objects.update_or_create(
            id=team['id'],
            defaults={
                'name': team['name'],
                'short_name': team['short_name'],
                'strength_overall_home': team['strength_overall_home'],
                'strength_overall_away': team['strength_overall_away'],
                'strength_attack_home': team['strength_attack_home'],
                'strength_attack_away': team['strength_attack_away'],
                'strength_defence_home': team['strength_defence_home'],
                'strength_defence_away': team['strength_defence_away'],
            }
        )


@transaction.atomic
def sync_players(data):
    from fpl_data.models import Player, PremTeam
    for el in data['elements']:
        team = PremTeam.objects.get(id=el['team'])
        Player.objects.update_or_create(
            id=el['id'],
            defaults={
                'first_name': el['first_name'],
                'second_name': el['second_name'],
                'web_name': el['web_name'],
                'team': team,
                'position': el['element_type'],
                'now_cost': el['now_cost'],
                'total_points': el['total_points'],
                'form': float(el['form'] or 0),
                'selected_by_percent': float(el['selected_by_percent'] or 0),
                'transfers_in_event': el['transfers_in_event'],
                'transfers_out_event': el['transfers_out_event'],
                'ict_index': float(el['ict_index'] or 0),
                'influence': float(el['influence'] or 0),
                'creativity': float(el['creativity'] or 0),
                'threat': float(el['threat'] or 0),
                'goals_scored': el['goals_scored'],
                'assists': el['assists'],
                'clean_sheets': el['clean_sheets'],
                'bonus': el['bonus'],
                'minutes': el['minutes'],
                'goals_conceded': el['goals_conceded'],
                'saves': el['saves'],
                'yellow_cards': el['yellow_cards'],
                'red_cards': el['red_cards'],
                'own_goals': el['own_goals'],
                'penalties_saved': el['penalties_saved'],
                'penalties_missed': el['penalties_missed'],
            }
        )


@transaction.atomic
def sync_fixtures(fixtures_data):
    from fpl_data.models import Fixture, Gameweek, PremTeam

    # Count how many fixtures each team has per GW to detect doubles
    gw_team_counts = {}
    for f in fixtures_data:
        gw = f.get('event')
        if gw is None:
            continue
        for team_id in [f['team_h'], f['team_a']]:
            key = (gw, team_id)
            gw_team_counts[key] = gw_team_counts.get(key, 0) + 1

    for f in fixtures_data:
        gw = f.get('event')
        if gw is None:
            continue
        try:
            gameweek = Gameweek.objects.get(id=gw)
            home_team = PremTeam.objects.get(id=f['team_h'])
            away_team = PremTeam.objects.get(id=f['team_a'])
        except (Gameweek.DoesNotExist, PremTeam.DoesNotExist):
            continue

        h_count = gw_team_counts.get((gw, f['team_h']), 1)
        a_count = gw_team_counts.get((gw, f['team_a']), 1)
        is_double = h_count > 1 or a_count > 1

        Fixture.objects.update_or_create(
            id=f['id'],
            defaults={
                'gameweek': gameweek,
                'home_team': home_team,
                'away_team': away_team,
                'team_h_difficulty': f['team_h_difficulty'],
                'team_a_difficulty': f['team_a_difficulty'],
                'kickoff_time': f.get('kickoff_time'),
                'finished': f.get('finished', False),
                'is_double': is_double,
                'is_blank': False,
            }
        )


@transaction.atomic
def sync_player_histories(player_id, history_data):
    from fpl_data.models import Player, Gameweek, PlayerHistory
    try:
        player = Player.objects.get(id=player_id)
    except Player.DoesNotExist:
        return
    for entry in history_data:
        try:
            gameweek = Gameweek.objects.get(id=entry['round'])
        except Gameweek.DoesNotExist:
            continue
        PlayerHistory.objects.update_or_create(
            player=player,
            gameweek=gameweek,
            defaults={
                'total_points': entry['total_points'],
                'minutes': entry['minutes'],
                'goals_scored': entry['goals_scored'],
                'assists': entry['assists'],
                'clean_sheets': entry['clean_sheets'],
                'bonus': entry['bonus'],
                'value': entry['value'],
                'goals_conceded': entry['goals_conceded'],
                'saves': entry['saves'],
                'yellow_cards': entry['yellow_cards'],
                'red_cards': entry['red_cards'],
                'own_goals': entry['own_goals'],
                'penalties_saved': entry['penalties_saved'],
                'penalties_missed': entry['penalties_missed'],
            }
        )


def sync_all():
    bootstrap = fetch_bootstrap()
    sync_gameweeks(bootstrap)
    sync_prem_teams(bootstrap)
    sync_players(bootstrap)

    fixtures = fetch_fixtures()
    sync_fixtures(fixtures)

    # Fetch per-player history for all players
    from fpl_data.models import Player
    for player in Player.objects.all():
        data = fetch_player_history(player.id)
        sync_player_histories(player.id, data['history'])
```

- [ ] **Step 4: Write the management command**

```python
# backend/fpl_data/management/commands/sync_fpl.py
from django.core.management.base import BaseCommand
from fpl_data.fetcher import sync_all


class Command(BaseCommand):
    help = 'Sync all FPL data from the official API into the database'

    def handle(self, *args, **options):
        self.stdout.write('Syncing FPL data...')
        sync_all()
        self.stdout.write(self.style.SUCCESS('Sync complete.'))
```

- [ ] **Step 5: Run fetcher tests**

```bash
pytest fpl_data/tests/test_fetcher.py -v
```

Expected: `5 passed`

- [ ] **Step 6: Run full test suite**

```bash
pytest -v
```

Expected: all previous tests still passing

- [ ] **Step 7: Commit**

```bash
cd /Users/bjarnianton/Projects/Fantasy
git add backend/
git commit -m "feat: fpl api fetcher, sync functions, and cron management command"
```

---

## Task 4: Rating Algorithm

**Files:**
- Create: `backend/teams/rating.py`
- Create: `backend/teams/tests/conftest.py`
- Create: `backend/teams/tests/test_rating.py`

- [ ] **Step 1: Write failing rating tests**

```python
# backend/teams/tests/test_rating.py
import pytest
from teams.rating import (
    compute_fixture_score,
    compute_form_score,
    compute_value_score,
    compute_balance_score,
    compute_captaincy_score,
    compute_player_score,
    compute_team_rating,
)


def test_fixture_score_easy_fixtures():
    # All FDR 2 fixtures → high score
    fdrs = [2, 2, 2, 2, 2]
    score = compute_fixture_score(fdrs)
    assert score > 75


def test_fixture_score_hard_fixtures():
    # All FDR 5 fixtures → low score
    fdrs = [5, 5, 5, 5, 5]
    score = compute_fixture_score(fdrs)
    assert score < 10


def test_fixture_score_mixed():
    easy = compute_fixture_score([2, 2, 2, 2, 2])
    hard = compute_fixture_score([4, 4, 4, 4, 4])
    assert easy > hard


def test_fixture_score_blank_gameweek():
    # Blank represented as None
    score = compute_fixture_score([None, 3, 3, 3, 3])
    mixed = compute_fixture_score([3, 3, 3, 3, 3])
    assert score < mixed


def test_fixture_score_double_gameweek():
    # Double represented as list of two FDRs in first slot
    double = compute_fixture_score([[2, 2], 3, 3, 3, 3])
    single = compute_fixture_score([2, 3, 3, 3, 3])
    assert double > single


def test_form_score_high_scorer():
    # 15, 12, 10, 8 pts in last 4 GWs (most recent first)
    score = compute_form_score([15, 12, 10, 8], position_max=15, position_min=0)
    assert score > 80


def test_form_score_blank_player():
    score = compute_form_score([2, 1, 2, 1], position_max=15, position_min=0)
    assert score < 30


def test_value_score_returns_0_to_100():
    score = compute_value_score(total_points=180, now_cost=101,
                                 position_max_ppm=2.5, position_min_ppm=0.5)
    assert 0 <= score <= 100


def test_balance_score_penalises_club_overload():
    # 4 players from same club → penalty
    clubs = [1, 1, 1, 1, 2, 3, 4, 5, 6, 7, 8]
    score_overloaded = compute_balance_score(clubs, squad_value=1000, starters_value=850)
    clubs_spread = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]
    score_spread = compute_balance_score(clubs_spread, squad_value=1000, starters_value=850)
    assert score_spread > score_overloaded


def test_captaincy_score_scales_0_to_100():
    score = compute_captaincy_score(player_fixture=85, player_form=90,
                                     all_fixture_scores=[85, 70, 60],
                                     all_form_scores=[90, 75, 65])
    assert 0 <= score <= 100


def test_player_score_weighted_sum():
    score = compute_player_score(fixture=80, form=70, value=60, balance=75, captaincy=85)
    expected = (80 * 0.30) + (70 * 0.25) + (60 * 0.20) + (75 * 0.15) + (85 * 0.10)
    assert abs(score - expected) < 0.01


def test_team_rating_average():
    scores = [80, 70, 90, 60, 75, 85, 65, 70, 80, 75, 90]
    assert abs(compute_team_rating(scores) - sum(scores) / 11) < 0.01
```

- [ ] **Step 2: Run tests to confirm they fail**

```bash
pytest teams/tests/test_rating.py -v
```

Expected: `ImportError`

- [ ] **Step 3: Write `teams/rating.py`**

```python
def compute_fixture_score(fdrs):
    """
    fdrs: list of 5 items, each is int 1-5, None (blank), or [int, int] (double GW).
    Returns 0-100.
    """
    weights = [0.35, 0.25, 0.20, 0.12, 0.08]
    total = 0.0
    for fdr, weight in zip(fdrs, weights):
        if fdr is None:
            # Blank GW: penalise heavily
            slot_score = 0
        elif isinstance(fdr, list):
            # Double GW: average both FDRs, convert, add bonus
            avg_fdr = sum(fdr) / len(fdr)
            slot_score = min(100, ((5 - avg_fdr) / 4) * 100 + 10)
        else:
            slot_score = ((5 - fdr) / 4) * 100
        total += slot_score * weight
    return round(total, 2)


def compute_form_score(last_4_gw_points, position_max, position_min):
    """
    last_4_gw_points: list of 4 ints, most recent first.
    Normalised within position. Returns 0-100.
    """
    weights = [0.40, 0.30, 0.20, 0.10]
    padded = (last_4_gw_points + [0, 0, 0, 0])[:4]
    raw = sum(pts * w for pts, w in zip(padded, weights))
    if position_max == position_min:
        return 50.0
    score = (raw - position_min) / (position_max - position_min) * 100
    return round(max(0, min(100, score)), 2)


def compute_value_score(total_points, now_cost, position_max_ppm, position_min_ppm):
    """
    Points per million, normalised within position. Returns 0-100.
    now_cost is in tenths (e.g. 101 = £10.1m).
    """
    price = now_cost / 10
    ppm = total_points / price if price > 0 else 0
    if position_max_ppm == position_min_ppm:
        return 50.0
    score = (ppm - position_min_ppm) / (position_max_ppm - position_min_ppm) * 100
    return round(max(0, min(100, score)), 2)


def compute_balance_score(starter_team_ids, squad_value, starters_value):
    """
    starter_team_ids: list of 11 PremTeam ids (starting 11 only).
    squad_value / starters_value: total cost in tenths.
    Returns 0-100.
    """
    score = 100.0

    # Club concentration penalty
    from collections import Counter
    counts = Counter(starter_team_ids)
    for club, count in counts.items():
        if count > 3:
            score -= (count - 3) * 15

    # Budget concentration: bench value vs total
    bench_value = squad_value - starters_value
    if squad_value > 0:
        bench_ratio = bench_value / squad_value
        if bench_ratio < 0.10:
            score -= 10  # weak bench

    return round(max(0, min(100, score)), 2)


def compute_captaincy_score(player_fixture, player_form, all_fixture_scores, all_form_scores):
    """
    Rates how strong this player is as a captaincy option vs all players in the game.
    Returns 0-100.
    """
    player_cap_potential = (player_fixture * 0.50) + (player_form * 0.50)
    all_potentials = [
        (f * 0.50) + (fm * 0.50)
        for f, fm in zip(all_fixture_scores, all_form_scores)
    ]
    max_potential = max(all_potentials) if all_potentials else 100
    min_potential = min(all_potentials) if all_potentials else 0
    if max_potential == min_potential:
        return 50.0
    score = (player_cap_potential - min_potential) / (max_potential - min_potential) * 100
    return round(max(0, min(100, score)), 2)


def compute_player_score(fixture, form, value, balance, captaincy):
    """Weighted combination. Returns 0-100."""
    return round(
        (fixture * 0.30) + (form * 0.25) + (value * 0.20) +
        (balance * 0.15) + (captaincy * 0.10),
        2
    )


def compute_team_rating(starting_eleven_scores):
    """Average of 11 player scores. Returns 0-100."""
    if not starting_eleven_scores:
        return 0.0
    return round(sum(starting_eleven_scores) / len(starting_eleven_scores), 2)
```

- [ ] **Step 4: Run rating tests**

```bash
pytest teams/tests/test_rating.py -v
```

Expected: `12 passed`

- [ ] **Step 5: Commit**

```bash
cd /Users/bjarnianton/Projects/Fantasy
git add backend/
git commit -m "feat: rating algorithm with fixture, form, value, balance, captaincy scores"
```

---

## Task 5: Team Endpoints

**Files:**
- Create: `backend/teams/serializers.py`
- Create: `backend/teams/views.py`
- Create: `backend/teams/urls.py`
- Create: `backend/teams/tests/test_views.py`
- Modify: `backend/teams/tests/conftest.py` (create)

- [ ] **Step 1: Write `teams/tests/conftest.py`**

```python
import pytest
from fpl_data.models import Gameweek, PremTeam, Player, Fixture, PlayerHistory


@pytest.fixture
def gameweek(db):
    return Gameweek.objects.create(id=32, name="Gameweek 32", is_current=True,
        is_finished=False, average_entry_score=55, highest_score=120)


@pytest.fixture
def arsenal(db):
    return PremTeam.objects.create(id=1, name="Arsenal", short_name="ARS",
        strength_overall_home=1300, strength_overall_away=1250,
        strength_attack_home=1300, strength_attack_away=1250,
        strength_defence_home=1300, strength_defence_away=1250)


@pytest.fixture
def saka(db, arsenal):
    return Player.objects.create(id=1, first_name="Bukayo", second_name="Saka",
        web_name="Saka", team=arsenal, position=3, now_cost=101, total_points=180,
        form=7.4, selected_by_percent=45.2, transfers_in_event=50000,
        transfers_out_event=20000, ict_index=280.5, influence=850.0,
        creativity=920.0, threat=700.0, goals_scored=12, assists=10,
        clean_sheets=5, bonus=25, minutes=2700, goals_conceded=30,
        saves=0, yellow_cards=2, red_cards=0, own_goals=0,
        penalties_saved=0, penalties_missed=1)


@pytest.fixture
def saka_history(db, saka, gameweek):
    return PlayerHistory.objects.create(player=saka, gameweek=gameweek,
        total_points=12, minutes=90, goals_scored=1, assists=1,
        clean_sheets=1, bonus=3, value=101, goals_conceded=0,
        saves=0, yellow_cards=0, red_cards=0, own_goals=0,
        penalties_saved=0, penalties_missed=0)
```

- [ ] **Step 2: Write failing view tests**

```python
# backend/teams/tests/test_views.py
import pytest
from unittest.mock import patch
from rest_framework.test import APIClient
from fpl_data.models import Fixture

MOCK_PICKS = {
    'picks': [
        {'element': 1, 'position': 1, 'multiplier': 1, 'is_sub': False},
    ],
    'entry_history': {'event': 32, 'total_points': 55, 'rank': 100000,
                      'value': 1000, 'bank': 5},
}

MOCK_TEAM_INFO = {
    'name': "Bjarni's FC",
    'summary_overall_rank': 142831,
}


@pytest.fixture
def client():
    return APIClient()


@pytest.mark.django_db
@patch('teams.views.fetch_team')
@patch('teams.views.fetch_team_picks')
def test_team_endpoint_returns_squad(mock_picks, mock_team, client, saka, saka_history, gameweek):
    mock_team.return_value = MOCK_TEAM_INFO
    mock_picks.return_value = MOCK_PICKS
    response = client.get('/api/team/123456/')
    assert response.status_code == 200
    data = response.json()
    assert data['team_name'] == "Bjarni's FC"
    assert len(data['players']) == 1
    assert data['players'][0]['web_name'] == 'Saka'


@pytest.mark.django_db
@patch('teams.views.fetch_team')
@patch('teams.views.fetch_team_picks')
def test_rating_endpoint_returns_scores(mock_picks, mock_team, client, saka, saka_history, gameweek, arsenal):
    mock_team.return_value = MOCK_TEAM_INFO
    mock_picks.return_value = MOCK_PICKS
    Fixture.objects.create(id=1, gameweek=gameweek, home_team=arsenal, away_team=arsenal,
        team_h_difficulty=3, team_a_difficulty=2, finished=False,
        is_blank=False, is_double=False)
    response = client.get('/api/team/123456/rating/')
    assert response.status_code == 200
    data = response.json()
    assert 'team_rating' in data
    assert 'breakdown' in data
    assert 0 <= data['team_rating'] <= 100
```

- [ ] **Step 3: Run tests to confirm they fail**

```bash
pytest teams/tests/test_views.py -v
```

Expected: 404 or import errors

- [ ] **Step 4: Write `teams/serializers.py`**

```python
from rest_framework import serializers


class PlayerPickSerializer(serializers.Serializer):
    id = serializers.IntegerField()
    web_name = serializers.CharField()
    first_name = serializers.CharField()
    second_name = serializers.CharField()
    position = serializers.IntegerField()
    team_short = serializers.CharField()
    now_cost = serializers.FloatField()
    total_points = serializers.IntegerField()
    form = serializers.FloatField()
    selected_by_percent = serializers.FloatField()
    is_sub = serializers.BooleanField()
    multiplier = serializers.IntegerField()
    next_fixtures = serializers.ListField()
    player_score = serializers.FloatField()


class TeamRatingSerializer(serializers.Serializer):
    team_rating = serializers.FloatField()
    breakdown = serializers.DictField()
    players = PlayerPickSerializer(many=True)
```

- [ ] **Step 5: Write `teams/views.py`**

```python
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from fpl_data.fetcher import fetch_team, fetch_team_picks
from fpl_data.models import Player, Fixture, PlayerHistory, Gameweek
from teams.rating import (
    compute_fixture_score, compute_form_score, compute_value_score,
    compute_balance_score, compute_captaincy_score,
    compute_player_score, compute_team_rating,
)


def _get_current_gameweek():
    return Gameweek.objects.filter(is_current=True).first()


def _get_player_fdrs(player, current_gw_id, n=5):
    """Return list of n FDR values for this player's team from current GW onwards."""
    upcoming = Fixture.objects.filter(
        gameweek__id__gte=current_gw_id
    ).filter(
        home_team=player.team
    ) | Fixture.objects.filter(
        gameweek__id__gte=current_gw_id
    ).filter(
        away_team=player.team
    )
    upcoming = upcoming.order_by('gameweek__id').select_related('gameweek')

    gw_fixtures = {}
    for f in upcoming:
        gw_id = f.gameweek_id
        fdr = f.fdr_for_team(player.team_id)
        if gw_id not in gw_fixtures:
            gw_fixtures[gw_id] = []
        gw_fixtures[gw_id].append(fdr)

    all_gw_ids = sorted(
        Gameweek.objects.filter(id__gte=current_gw_id).values_list('id', flat=True)
    )[:n]

    result = []
    for gw_id in all_gw_ids:
        fdrs_in_gw = gw_fixtures.get(gw_id)
        if not fdrs_in_gw:
            result.append(None)
        elif len(fdrs_in_gw) == 1:
            result.append(fdrs_in_gw[0])
        else:
            result.append(fdrs_in_gw)
    return result


def _get_last_4_gw_points(player, current_gw_id):
    histories = PlayerHistory.objects.filter(
        player=player,
        gameweek__id__lt=current_gw_id
    ).order_by('-gameweek__id')[:4]
    return [h.total_points for h in histories]


def _build_rated_players(picks, gw):
    player_ids = [p['element'] for p in picks]
    players = {p.id: p for p in Player.objects.filter(id__in=player_ids).select_related('team')}

    # Pre-compute normalization ranges per position
    all_players = list(Player.objects.select_related('team'))
    position_ppm = {}
    position_form_raw = {}
    for pl in all_players:
        pos = pl.position
        price = pl.now_cost / 10
        ppm = pl.total_points / price if price > 0 else 0
        last4 = _get_last_4_gw_points(pl, gw.id)
        weights = [0.40, 0.30, 0.20, 0.10]
        padded = (last4 + [0, 0, 0, 0])[:4]
        raw_form = sum(pts * w for pts, w in zip(padded, weights))
        position_ppm.setdefault(pos, []).append(ppm)
        position_form_raw.setdefault(pos, []).append(raw_form)

    pos_ppm_range = {
        pos: (min(vals), max(vals)) for pos, vals in position_ppm.items()
    }
    pos_form_range = {
        pos: (min(vals), max(vals)) for pos, vals in position_form_raw.items()
    }

    rated = []
    fixture_scores = []
    form_scores = []

    starters = [p for p in picks if not p['is_sub']]
    starter_ids = {p['element'] for p in starters}
    starter_team_ids = [players[p['element']].team_id for p in starters if p['element'] in players]
    starters_value = sum(players[p['element']].now_cost for p in starters if p['element'] in players)
    squad_value = sum(players[p['element']].now_cost for p in picks if p['element'] in players)

    balance = compute_balance_score(starter_team_ids, squad_value, starters_value)

    for pick in picks:
        player = players.get(pick['element'])
        if not player:
            continue

        pos = player.position
        fdrs = _get_player_fdrs(player, gw.id)
        last4 = _get_last_4_gw_points(player, gw.id)

        f_score = compute_fixture_score(fdrs)
        ppm_min, ppm_max = pos_ppm_range.get(pos, (0, 1))
        form_min, form_max = pos_form_range.get(pos, (0, 1))

        fm_score = compute_form_score(last4, position_max=form_max, position_min=form_min)
        v_score = compute_value_score(
            player.total_points, player.now_cost,
            position_max_ppm=ppm_max, position_min_ppm=ppm_min
        )

        fixture_scores.append(f_score)
        form_scores.append(fm_score)

        rated.append({
            'player': player,
            'pick': pick,
            'fixture_score': f_score,
            'form_score': fm_score,
            'value_score': v_score,
            'balance_score': balance,
            'fdrs': fdrs,
            'is_starter': not pick['is_sub'],
        })

    # Captaincy scores require all fixture + form scores
    for item in rated:
        cap_score = compute_captaincy_score(
            item['fixture_score'], item['form_score'],
            fixture_scores, form_scores
        )
        item['captaincy_score'] = cap_score
        item['player_score'] = compute_player_score(
            item['fixture_score'], item['form_score'],
            item['value_score'], item['balance_score'], cap_score
        )

    return rated, balance


class TeamView(APIView):
    def get(self, request, fpl_id):
        gw = _get_current_gameweek()
        if not gw:
            return Response({'error': 'No current gameweek found'}, status=503)
        try:
            team_info = fetch_team(fpl_id)
            picks_data = fetch_team_picks(fpl_id, gw.id)
        except Exception:
            return Response({'error': 'Could not fetch team from FPL API'}, status=502)

        rated, _ = _build_rated_players(picks_data['picks'], gw)

        players_out = []
        for item in rated:
            pl = item['player']
            players_out.append({
                'id': pl.id,
                'web_name': pl.web_name,
                'first_name': pl.first_name,
                'second_name': pl.second_name,
                'position': pl.position,
                'team_short': pl.team.short_name,
                'now_cost': pl.price,
                'total_points': pl.total_points,
                'form': pl.form,
                'selected_by_percent': pl.selected_by_percent,
                'is_sub': item['pick']['is_sub'],
                'multiplier': item['pick']['multiplier'],
                'next_fixtures': item['fdrs'],
                'player_score': item['player_score'],
            })

        return Response({
            'team_name': team_info.get('name', ''),
            'overall_rank': team_info.get('summary_overall_rank'),
            'gameweek': gw.id,
            'players': players_out,
        })


class TeamRatingView(APIView):
    def get(self, request, fpl_id):
        gw = _get_current_gameweek()
        if not gw:
            return Response({'error': 'No current gameweek found'}, status=503)
        try:
            fetch_team(fpl_id)
            picks_data = fetch_team_picks(fpl_id, gw.id)
        except Exception:
            return Response({'error': 'Could not fetch team from FPL API'}, status=502)

        rated, balance = _build_rated_players(picks_data['picks'], gw)
        starters = [r for r in rated if r['is_starter']]

        if not starters:
            return Response({'error': 'No starters found'}, status=400)

        team_rating = compute_team_rating([r['player_score'] for r in starters])

        breakdown = {
            'fixture': round(sum(r['fixture_score'] for r in starters) / len(starters), 2),
            'form': round(sum(r['form_score'] for r in starters) / len(starters), 2),
            'value': round(sum(r['value_score'] for r in starters) / len(starters), 2),
            'balance': round(balance, 2),
            'captaincy': round(sum(r['captaincy_score'] for r in starters) / len(starters), 2),
        }

        players_out = [{
            'id': r['player'].id,
            'web_name': r['player'].web_name,
            'position': r['player'].position,
            'team_short': r['player'].team.short_name,
            'player_score': r['player_score'],
            'is_sub': not r['is_starter'],
        } for r in rated]

        return Response({
            'team_rating': team_rating,
            'breakdown': breakdown,
            'players': players_out,
        })
```

- [ ] **Step 6: Write `teams/urls.py`**

```python
from django.urls import path
from teams.views import TeamView, TeamRatingView

urlpatterns = [
    path('team/<int:fpl_id>/', TeamView.as_view()),
    path('team/<int:fpl_id>/rating/', TeamRatingView.as_view()),
]
```

- [ ] **Step 7: Run view tests**

```bash
pytest teams/tests/test_views.py -v
```

Expected: `2 passed`

- [ ] **Step 8: Run full suite**

```bash
pytest -v
```

Expected: all green

- [ ] **Step 9: Commit**

```bash
cd /Users/bjarnianton/Projects/Fantasy
git add backend/
git commit -m "feat: team import and rating endpoints"
```

---

## Task 6: Transfer Recommendation Engine

**Files:**
- Create: `backend/transfers/engine.py`
- Create: `backend/transfers/serializers.py`
- Create: `backend/transfers/views.py`
- Create: `backend/transfers/urls.py`
- Create: `backend/transfers/tests/test_engine.py`

- [ ] **Step 1: Write failing engine tests**

```python
# backend/transfers/tests/test_engine.py
import pytest
from transfers.engine import find_weakest_players, find_replacements


def test_find_weakest_players_returns_3():
    rated = [
        {'player_id': 1, 'player_score': 80, 'position': 3, 'now_cost': 101, 'web_name': 'Saka', 'team_short': 'ARS', 'is_sub': False},
        {'player_id': 2, 'player_score': 40, 'position': 3, 'now_cost': 60, 'web_name': 'Low', 'team_short': 'BUR', 'is_sub': False},
        {'player_id': 3, 'player_score': 35, 'position': 2, 'now_cost': 55, 'web_name': 'Worst', 'team_short': 'SHU', 'is_sub': False},
        {'player_id': 4, 'player_score': 90, 'position': 4, 'now_cost': 90, 'web_name': 'Top', 'team_short': 'LIV', 'is_sub': False},
        {'player_id': 5, 'player_score': 38, 'position': 1, 'now_cost': 45, 'web_name': 'Mid', 'team_short': 'EVE', 'is_sub': False},
    ]
    weakest = find_weakest_players(rated, n=3)
    assert len(weakest) == 3
    scores = [w['player_score'] for w in weakest]
    assert scores == sorted(scores)


def test_find_replacements_within_budget():
    candidates = [
        {'id': 10, 'web_name': 'A', 'team_short': 'BRE', 'now_cost': 55, 'position': 2,
         'player_score': 85, 'form': 7.0, 'selected_by_percent': 15.0},
        {'id': 11, 'web_name': 'B', 'team_short': 'FUL', 'now_cost': 70, 'position': 2,
         'player_score': 80, 'form': 6.0, 'selected_by_percent': 8.0},
        {'id': 12, 'web_name': 'C', 'team_short': 'CHE', 'now_cost': 80, 'position': 2,
         'player_score': 90, 'form': 8.0, 'selected_by_percent': 5.0},
    ]
    # Budget = selling price + ITB = 60 + 5 = 65
    replacements = find_replacements(candidates, selling_cost=60, itb=5, position=2, n=3)
    # C costs 80 which is > 65 budget, should be excluded
    names = [r['web_name'] for r in replacements]
    assert 'C' not in names
    assert 'A' in names


def test_find_replacements_flags_differential():
    candidates = [
        {'id': 10, 'web_name': 'Diff', 'team_short': 'BRE', 'now_cost': 55, 'position': 2,
         'player_score': 85, 'form': 7.0, 'selected_by_percent': 4.9},
        {'id': 11, 'web_name': 'Popular', 'team_short': 'FUL', 'now_cost': 55, 'position': 2,
         'player_score': 80, 'form': 6.0, 'selected_by_percent': 25.0},
    ]
    replacements = find_replacements(candidates, selling_cost=60, itb=10, position=2, n=3)
    diff = next(r for r in replacements if r['web_name'] == 'Diff')
    assert diff['is_differential'] is True
    popular = next(r for r in replacements if r['web_name'] == 'Popular')
    assert popular['is_differential'] is False
```

- [ ] **Step 2: Run to confirm failure**

```bash
pytest transfers/tests/test_engine.py -v
```

Expected: `ImportError`

- [ ] **Step 3: Write `transfers/engine.py`**

```python
def find_weakest_players(rated_starters, n=3):
    """Return n starters with lowest player_score, sorted ascending."""
    starters = [r for r in rated_starters if not r.get('is_sub', False)]
    return sorted(starters, key=lambda r: r['player_score'])[:n]


def find_replacements(candidates, selling_cost, itb, position, n=3):
    """
    candidates: list of dicts with keys id, web_name, team_short, now_cost,
                position, player_score, form, selected_by_percent.
    selling_cost: the selling price of the player being transferred out (tenths).
    itb: in-the-bank amount (tenths).
    Returns up to n replacements within budget, sorted by player_score desc.
    """
    budget = selling_cost + itb
    eligible = [
        c for c in candidates
        if c['position'] == position and c['now_cost'] <= budget
    ]
    eligible.sort(key=lambda c: c['player_score'], reverse=True)
    result = []
    for c in eligible[:n]:
        result.append({
            **c,
            'budget_saving': budget - c['now_cost'],
            'is_differential': c['selected_by_percent'] < 10.0,
        })
    return result
```

- [ ] **Step 4: Write `transfers/views.py`**

```python
from rest_framework.views import APIView
from rest_framework.response import Response
from fpl_data.fetcher import fetch_team, fetch_team_picks
from fpl_data.models import Player, PlayerHistory, Fixture, Gameweek
from teams.views import _build_rated_players, _get_current_gameweek, _get_player_fdrs
from teams.rating import (compute_fixture_score, compute_form_score, compute_value_score,
                           compute_captaincy_score, compute_player_score)
from transfers.engine import find_weakest_players, find_replacements


def _score_player(player, gw, pos_ppm_range, pos_form_range, all_fixture_scores, all_form_scores):
    from teams.views import _get_last_4_gw_points
    fdrs = _get_player_fdrs(player, gw.id)
    last4 = _get_last_4_gw_points(player, gw.id)
    pos = player.position
    ppm_min, ppm_max = pos_ppm_range.get(pos, (0, 1))
    form_min, form_max = pos_form_range.get(pos, (0, 1))
    f = compute_fixture_score(fdrs)
    fm = compute_form_score(last4, form_max, form_min)
    v = compute_value_score(player.total_points, player.now_cost, ppm_max, ppm_min)
    cap = compute_captaincy_score(f, fm, all_fixture_scores, all_form_scores)
    return compute_player_score(f, fm, v, 75, cap), fdrs


class TransfersView(APIView):
    def get(self, request, fpl_id):
        gw = _get_current_gameweek()
        if not gw:
            return Response({'error': 'No current gameweek'}, status=503)
        try:
            fetch_team(fpl_id)
            picks_data = fetch_team_picks(fpl_id, gw.id)
        except Exception:
            return Response({'error': 'FPL API unavailable'}, status=502)

        rated, _ = _build_rated_players(picks_data['picks'], gw)
        itb = picks_data.get('entry_history', {}).get('bank', 0)

        rated_simple = [{
            'player_id': r['player'].id,
            'player_score': r['player_score'],
            'position': r['player'].position,
            'now_cost': r['player'].now_cost,
            'web_name': r['player'].web_name,
            'team_short': r['player'].team.short_name,
            'is_sub': not r['is_starter'],
        } for r in rated]

        weakest = find_weakest_players(rated_simple, n=3)

        # Build candidate pool: all players not in current squad
        squad_ids = {r['player_id'] for r in rated_simple}
        all_players = list(Player.objects.exclude(id__in=squad_ids).select_related('team'))

        # Compute global fixture/form scores for captaincy normalisation
        all_fixture_scores = [50.0] * len(all_players)
        all_form_scores = [50.0] * len(all_players)

        # Quick ppm/form ranges (reuse from all players)
        from teams.views import _get_last_4_gw_points
        pos_ppm: dict = {}
        pos_form: dict = {}
        for pl in all_players:
            price = pl.now_cost / 10
            ppm = pl.total_points / price if price > 0 else 0
            last4 = _get_last_4_gw_points(pl, gw.id)
            weights = [0.40, 0.30, 0.20, 0.10]
            padded = (last4 + [0, 0, 0, 0])[:4]
            raw_form = sum(pts * w for pts, w in zip(padded, weights))
            pos_ppm.setdefault(pl.position, []).append(ppm)
            pos_form.setdefault(pl.position, []).append(raw_form)

        pos_ppm_range = {pos: (min(v), max(v)) for pos, v in pos_ppm.items()}
        pos_form_range = {pos: (min(v), max(v)) for pos, v in pos_form.items()}

        candidates = []
        for pl in all_players:
            score, fdrs = _score_player(pl, gw, pos_ppm_range, pos_form_range,
                                         all_fixture_scores, all_form_scores)
            candidates.append({
                'id': pl.id,
                'web_name': pl.web_name,
                'team_short': pl.team.short_name,
                'now_cost': pl.now_cost,
                'position': pl.position,
                'player_score': score,
                'form': pl.form,
                'selected_by_percent': pl.selected_by_percent,
                'next_fixtures': fdrs,
            })

        result = []
        for weak in weakest:
            reps = find_replacements(
                candidates,
                selling_cost=weak['now_cost'],
                itb=itb,
                position=weak['position'],
                n=3,
            )
            result.append({
                'sell': weak,
                'replacements': reps,
            })

        return Response({'itb': itb / 10, 'suggestions': result})
```

- [ ] **Step 5: Write `transfers/urls.py`**

```python
from django.urls import path
from transfers.views import TransfersView

urlpatterns = [
    path('team/<int:fpl_id>/transfers/', TransfersView.as_view()),
]
```

- [ ] **Step 6: Run engine tests**

```bash
pytest transfers/tests/test_engine.py -v
```

Expected: `3 passed`

- [ ] **Step 7: Run full suite**

```bash
pytest -v
```

Expected: all green

- [ ] **Step 8: Commit**

```bash
cd /Users/bjarnianton/Projects/Fantasy
git add backend/
git commit -m "feat: transfer recommendation engine and endpoint"
```

---

## Task 7: Player Analytics, Fixture Calendar, and Gameweek Endpoints

**Files:**
- Create: `backend/players/views.py`, `players/serializers.py`, `players/urls.py`
- Create: `backend/fixtures/views.py`, `fixtures/serializers.py`, `fixtures/urls.py`
- Create: `backend/players/tests/test_views.py`
- Create: `backend/fixtures/tests/test_views.py`

- [ ] **Step 1: Write failing player view test**

```python
# backend/players/tests/test_views.py
import pytest
from rest_framework.test import APIClient
from fpl_data.models import Gameweek, PremTeam, Player, PlayerHistory, Fixture


@pytest.fixture
def client():
    return APIClient()


@pytest.mark.django_db
def test_player_detail_returns_stats(client):
    gw = Gameweek.objects.create(id=32, name='Gameweek 32', is_current=True,
        is_finished=False, average_entry_score=55, highest_score=120)
    team = PremTeam.objects.create(id=1, name='Arsenal', short_name='ARS',
        strength_overall_home=1300, strength_overall_away=1250,
        strength_attack_home=1300, strength_attack_away=1250,
        strength_defence_home=1300, strength_defence_away=1250)
    player = Player.objects.create(id=1, first_name='Bukayo', second_name='Saka',
        web_name='Saka', team=team, position=3, now_cost=101, total_points=180,
        form=7.4, selected_by_percent=45.2, transfers_in_event=50000,
        transfers_out_event=20000, ict_index=280.5, influence=850.0,
        creativity=920.0, threat=700.0, goals_scored=12, assists=10,
        clean_sheets=5, bonus=25, minutes=2700, goals_conceded=30,
        saves=0, yellow_cards=2, red_cards=0, own_goals=0,
        penalties_saved=0, penalties_missed=1)
    PlayerHistory.objects.create(player=player, gameweek=gw,
        total_points=12, minutes=90, goals_scored=1, assists=1,
        clean_sheets=1, bonus=3, value=101, goals_conceded=0,
        saves=0, yellow_cards=0, red_cards=0, own_goals=0,
        penalties_saved=0, penalties_missed=0)
    response = client.get('/api/player/1/')
    assert response.status_code == 200
    data = response.json()
    assert data['web_name'] == 'Saka'
    assert 'history' in data
    assert len(data['history']) == 1
    assert 'next_fixtures' in data
```

- [ ] **Step 2: Write failing fixture calendar test**

```python
# backend/fixtures/tests/test_views.py
import pytest
from rest_framework.test import APIClient
from fpl_data.models import Gameweek, PremTeam, Fixture


@pytest.fixture
def client():
    return APIClient()


@pytest.mark.django_db
def test_fixture_calendar_returns_all_clubs(client):
    gw = Gameweek.objects.create(id=32, name='Gameweek 32', is_current=True,
        is_finished=False, average_entry_score=0, highest_score=0)
    ars = PremTeam.objects.create(id=1, name='Arsenal', short_name='ARS',
        strength_overall_home=1300, strength_overall_away=1250,
        strength_attack_home=1300, strength_attack_away=1250,
        strength_defence_home=1300, strength_defence_away=1250)
    bre = PremTeam.objects.create(id=2, name='Brentford', short_name='BRE',
        strength_overall_home=1100, strength_overall_away=1050,
        strength_attack_home=1100, strength_attack_away=1050,
        strength_defence_home=1100, strength_defence_away=1050)
    Fixture.objects.create(id=1, gameweek=gw, home_team=ars, away_team=bre,
        team_h_difficulty=3, team_a_difficulty=2, finished=False,
        is_blank=False, is_double=False)
    response = client.get('/api/fixtures/')
    assert response.status_code == 200
    data = response.json()
    assert 'clubs' in data
    assert len(data['clubs']) == 2
    assert 'gameweeks' in data


@pytest.mark.django_db
def test_gameweek_summary(client):
    from unittest.mock import patch
    gw = Gameweek.objects.create(id=32, name='Gameweek 32', is_current=True,
        is_finished=True, average_entry_score=55, highest_score=120)

    MOCK_PICKS = {
        'picks': [],
        'entry_history': {'event': 32, 'points': 62, 'total_points': 1250,
                          'rank': 100000, 'value': 1000, 'bank': 5,
                          'points_on_bench': 8},
    }
    with patch('fixtures.views.fetch_team_picks', return_value=MOCK_PICKS):
        response = client.get('/api/gameweek/123456/')
    assert response.status_code == 200
    data = response.json()
    assert data['gw_points'] == 62
    assert data['average_points'] == 55
    assert data['points_on_bench'] == 8
```

- [ ] **Step 3: Run to confirm failure**

```bash
pytest players/tests/test_views.py fixtures/tests/test_views.py -v
```

Expected: 404s or import errors

- [ ] **Step 4: Write `players/views.py`**

```python
from rest_framework.views import APIView
from rest_framework.response import Response
from fpl_data.models import Player, PlayerHistory, Fixture, Gameweek
from teams.views import _get_player_fdrs, _get_current_gameweek


class PlayerDetailView(APIView):
    def get(self, request, player_id):
        try:
            player = Player.objects.select_related('team').get(id=player_id)
        except Player.DoesNotExist:
            return Response({'error': 'Player not found'}, status=404)

        gw = _get_current_gameweek()
        history = PlayerHistory.objects.filter(player=player).order_by('gameweek__id').select_related('gameweek')

        history_data = [{
            'gameweek': h.gameweek.name,
            'total_points': h.total_points,
            'minutes': h.minutes,
            'goals_scored': h.goals_scored,
            'assists': h.assists,
            'clean_sheets': h.clean_sheets,
            'bonus': h.bonus,
            'goals_conceded': h.goals_conceded,
            'saves': h.saves,
            'value': h.value / 10,
        } for h in history]

        home_history = [h for h in history if _is_home(h, player)]
        away_history = [h for h in history if not _is_home(h, player)]

        fdrs = _get_player_fdrs(player, gw.id, n=5) if gw else []

        return Response({
            'id': player.id,
            'web_name': player.web_name,
            'first_name': player.first_name,
            'second_name': player.second_name,
            'position': player.position,
            'team': player.team.name,
            'team_short': player.team.short_name,
            'now_cost': player.price,
            'total_points': player.total_points,
            'form': player.form,
            'selected_by_percent': player.selected_by_percent,
            'ict_index': player.ict_index,
            'goals_scored': player.goals_scored,
            'assists': player.assists,
            'clean_sheets': player.clean_sheets,
            'bonus': player.bonus,
            'goals_conceded': player.goals_conceded,
            'saves': player.saves,
            'yellow_cards': player.yellow_cards,
            'red_cards': player.red_cards,
            'history': history_data,
            'home_avg_points': _avg_points(home_history),
            'away_avg_points': _avg_points(away_history),
            'next_fixtures': fdrs,
        })


def _is_home(history_entry, player):
    fixture = Fixture.objects.filter(
        gameweek=history_entry.gameweek,
        home_team=player.team
    ).first()
    return fixture is not None


def _avg_points(history_list):
    if not history_list:
        return 0
    return round(sum(h.total_points for h in history_list) / len(history_list), 2)
```

- [ ] **Step 5: Write `players/urls.py`**

```python
from django.urls import path
from players.views import PlayerDetailView

urlpatterns = [
    path('player/<int:player_id>/', PlayerDetailView.as_view()),
]
```

- [ ] **Step 6: Write `fixtures/views.py`**

```python
from rest_framework.views import APIView
from rest_framework.response import Response
from fpl_data.fetcher import fetch_team_picks
from fpl_data.models import PremTeam, Fixture, Gameweek
from teams.views import _get_current_gameweek


class FixtureCalendarView(APIView):
    def get(self, request):
        gw = _get_current_gameweek()
        if not gw:
            return Response({'error': 'No current gameweek'}, status=503)

        upcoming_gws = list(
            Gameweek.objects.filter(id__gte=gw.id).order_by('id')[:8]
        )
        gw_ids = [g.id for g in upcoming_gws]

        clubs = list(PremTeam.objects.all().order_by('name'))
        fixtures = Fixture.objects.filter(gameweek__id__in=gw_ids).select_related(
            'home_team', 'away_team', 'gameweek'
        )

        # Index fixtures by (gw_id, team_id) → list of {opponent, fdr, venue}
        index: dict = {}
        for f in fixtures:
            for team, opponent, fdr, venue in [
                (f.home_team, f.away_team, f.team_h_difficulty, 'H'),
                (f.away_team, f.home_team, f.team_a_difficulty, 'A'),
            ]:
                key = (f.gameweek_id, team.id)
                index.setdefault(key, []).append({
                    'opponent': opponent.short_name,
                    'fdr': fdr,
                    'venue': venue,
                    'is_double': f.is_double,
                    'is_blank': f.is_blank,
                })

        clubs_out = []
        for club in clubs:
            gw_entries = []
            for gw_id in gw_ids:
                matches = index.get((gw_id, club.id), [])
                if not matches:
                    gw_entries.append({'blank': True})
                elif len(matches) == 1:
                    gw_entries.append(matches[0])
                else:
                    gw_entries.append({'double': True, 'matches': matches})
            avg_fdr = _avg_fdr(gw_entries)
            clubs_out.append({
                'id': club.id,
                'name': club.name,
                'short_name': club.short_name,
                'avg_fdr': avg_fdr,
                'gameweeks': gw_entries,
            })

        clubs_out.sort(key=lambda c: c['avg_fdr'])

        return Response({
            'gameweeks': [{'id': g.id, 'name': g.name} for g in upcoming_gws],
            'clubs': clubs_out,
        })


def _avg_fdr(gw_entries):
    fdrs = []
    for entry in gw_entries:
        if entry.get('blank'):
            fdrs.append(5)
        elif entry.get('double'):
            for m in entry['matches']:
                fdrs.append(m['fdr'])
        elif 'fdr' in entry:
            fdrs.append(entry['fdr'])
    return round(sum(fdrs) / len(fdrs), 2) if fdrs else 3.0


class GameweekSummaryView(APIView):
    def get(self, request, fpl_id):
        gw = _get_current_gameweek()
        if not gw:
            return Response({'error': 'No current gameweek'}, status=503)
        try:
            picks_data = fetch_team_picks(fpl_id, gw.id)
        except Exception:
            return Response({'error': 'FPL API unavailable'}, status=502)

        history = picks_data.get('entry_history', {})
        return Response({
            'gameweek': gw.name,
            'gw_points': history.get('points', 0),
            'total_points': history.get('total_points', 0),
            'average_points': gw.average_entry_score,
            'highest_score': gw.highest_score,
            'points_on_bench': history.get('points_on_bench', 0),
            'rank': history.get('rank'),
        })
```

- [ ] **Step 7: Write `fixtures/urls.py`**

```python
from django.urls import path
from fixtures.views import FixtureCalendarView, GameweekSummaryView

urlpatterns = [
    path('fixtures/', FixtureCalendarView.as_view()),
    path('gameweek/<int:fpl_id>/', GameweekSummaryView.as_view()),
]
```

- [ ] **Step 8: Add players and fixtures url includes to `fplanalytics/urls.py`**

The file already includes both. Verify with:

```bash
python manage.py show_urls 2>/dev/null || python manage.py check
```

Expected: `System check identified no issues`

- [ ] **Step 9: Run all remaining tests**

```bash
pytest -v
```

Expected: all green

- [ ] **Step 10: Commit**

```bash
cd /Users/bjarnianton/Projects/Fantasy
git add backend/
git commit -m "feat: player detail, fixture calendar, and gameweek summary endpoints"
```

---

## Task 8: Manual End-to-End Smoke Test

- [ ] **Step 1: Populate local DB with real FPL data**

```bash
cd /Users/bjarnianton/Projects/Fantasy/backend
source venv/bin/activate
python manage.py sync_fpl
```

Expected: `Sync complete.` (takes ~2–3 minutes for all player histories)

- [ ] **Step 2: Spot-check the team endpoint with your real FPL Team ID**

```bash
curl -s http://localhost:8000/api/team/YOUR_TEAM_ID/ | python -m json.tool | head -40
```

Expected: JSON with `team_name`, `players` array

- [ ] **Step 3: Spot-check rating endpoint**

```bash
curl -s http://localhost:8000/api/team/YOUR_TEAM_ID/rating/ | python -m json.tool
```

Expected: JSON with `team_rating` between 0 and 100, `breakdown` with 5 sub-scores

- [ ] **Step 4: Spot-check fixture calendar**

```bash
curl -s http://localhost:8000/api/fixtures/ | python -m json.tool | head -50
```

Expected: JSON with `clubs` array of 20 clubs sorted by `avg_fdr`

- [ ] **Step 5: Commit**

```bash
cd /Users/bjarnianton/Projects/Fantasy
git commit --allow-empty -m "chore: backend smoke test complete"
```

---

*Backend complete. Proceed to the frontend plan: `docs/superpowers/plans/2026-04-27-fpl-analytics-frontend.md`*
