"""
Player rating algorithm — five weighted components:
  Fixture   30%  — upcoming FDR (lower = better)
  Form      25%  — recent points per game
  Value     20%  — points per £m
  Balance   15%  — defensive contribution (clean sheets, saves, bonus)
  Captaincy 10%  — ICT index
"""

from fpl_data.models import Fixture, PlayerHistory

WEIGHTS = {
    'fixture': 0.30,
    'form': 0.25,
    'value': 0.20,
    'balance': 0.15,
    'captaincy': 0.10,
}

# FDR 1-5 → score 100-0
FDR_SCORE = {1: 100, 2: 80, 3: 50, 4: 20, 5: 0}

GW_LOOKBACK = 5  # gameweeks used for form / balance


def _fixture_score(player, upcoming_gameweek_ids):
    """Average FDR score across the next 3 fixtures for the player's team."""
    fixtures = (
        Fixture.objects
        .filter(gameweek_id__in=upcoming_gameweek_ids, finished=False)
        .filter(home_team_id=player.team_id) | Fixture.objects
        .filter(gameweek_id__in=upcoming_gameweek_ids, finished=False)
        .filter(away_team_id=player.team_id)
    ).order_by('gameweek_id')[:3]

    if not fixtures:
        return 50.0

    scores = [FDR_SCORE.get(f.fdr_for_team(player.team_id), 50) for f in fixtures]
    return sum(scores) / len(scores)


def _form_score(player, recent_gw_ids):
    """Average points per game over recent gameweeks, capped at 20 → 100."""
    histories = PlayerHistory.objects.filter(
        player=player, gameweek_id__in=recent_gw_ids
    )
    if not histories:
        return float(player.form) * 10  # fallback to season form

    avg = sum(h.total_points for h in histories) / len(recent_gw_ids)
    return min(avg / 20 * 100, 100)


def _value_score(player):
    """Points per £m, scaled so 10 pts/£m → 100."""
    if player.now_cost == 0:
        return 0.0
    pts_per_m = player.total_points / (player.now_cost / 10)
    return min(pts_per_m / 10 * 100, 100)


def _balance_score(player, recent_gw_ids):
    """Defensive contribution: clean sheets + saves + bonus over recent GWs."""
    histories = PlayerHistory.objects.filter(
        player=player, gameweek_id__in=recent_gw_ids
    )
    if not histories:
        raw = player.clean_sheets * 4 + player.saves + player.bonus
        return min(raw / 30 * 100, 100)

    raw = sum(h.clean_sheets * 4 + h.saves + h.bonus for h in histories)
    return min(raw / (len(recent_gw_ids) * 6) * 100, 100)


def _captaincy_score(player):
    """ICT index scaled: season total of 300 → 100."""
    return min(float(player.ict_index) / 300 * 100, 100)


def rate_player(player, upcoming_gameweek_ids, recent_gw_ids):
    """Return a 0-100 overall rating and component breakdown for a player."""
    components = {
        'fixture': _fixture_score(player, upcoming_gameweek_ids),
        'form': _form_score(player, recent_gw_ids),
        'value': _value_score(player),
        'balance': _balance_score(player, recent_gw_ids),
        'captaincy': _captaincy_score(player),
    }
    overall = sum(components[k] * WEIGHTS[k] for k in WEIGHTS)
    return {'overall': round(overall, 1), 'components': {k: round(v, 1) for k, v in components.items()}}


def rate_squad(players, upcoming_gameweek_ids, recent_gw_ids):
    """Rate a list of players, returning list sorted by overall descending."""
    rated = []
    for player in players:
        rating = rate_player(player, upcoming_gameweek_ids, recent_gw_ids)
        rated.append({'player': player, **rating})
    return sorted(rated, key=lambda x: x['overall'], reverse=True)
