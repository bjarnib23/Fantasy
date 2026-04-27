import requests

FPL_BASE = 'https://fantasy.premierleague.com/api'


def get_bootstrap():
    resp = requests.get(f'{FPL_BASE}/bootstrap-static/', timeout=10)
    resp.raise_for_status()
    return resp.json()


def get_fixtures():
    resp = requests.get(f'{FPL_BASE}/fixtures/', timeout=10)
    resp.raise_for_status()
    return resp.json()


def get_player_summary(player_id):
    resp = requests.get(f'{FPL_BASE}/element-summary/{player_id}/', timeout=10)
    resp.raise_for_status()
    return resp.json()


def get_entry(team_id):
    resp = requests.get(f'{FPL_BASE}/entry/{team_id}/', timeout=10)
    resp.raise_for_status()
    return resp.json()


def get_entry_picks(team_id, gameweek):
    resp = requests.get(f'{FPL_BASE}/entry/{team_id}/event/{gameweek}/picks/', timeout=10)
    resp.raise_for_status()
    return resp.json()
