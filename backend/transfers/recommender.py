from fpl_data.models import Player
from teams.rating import rate_player, rate_squad


def recommend_transfers(current_players, budget_remaining, upcoming_gw_ids, recent_gw_ids, max_suggestions=5):
    """
    For each player in current_players, find the best replacement available
    within the budget (player's price + budget_remaining).

    Returns a list of suggestions sorted by rating gain descending.
    Each suggestion: {
        'sell': rated_player_dict,
        'buy': rated_player_dict,
        'gain': float,
    }
    """
    current_ids = {p.id for p in current_players}

    rated_current = {
        p.id: rate_player(p, upcoming_gw_ids, recent_gw_ids)
        for p in current_players
    }

    all_players = list(
        Player.objects.exclude(id__in=current_ids).select_related('team')
    )
    rated_pool = rate_squad(all_players, upcoming_gw_ids, recent_gw_ids)

    suggestions = []

    for sell_player in current_players:
        sell_rating = rated_current[sell_player.id]
        max_cost = sell_player.now_cost + int(budget_remaining * 10)

        best_buy = None
        best_gain = 0.0

        for candidate in rated_pool:
            buy_player = candidate['player']
            if buy_player.position != sell_player.position:
                continue
            if buy_player.now_cost > max_cost:
                continue
            gain = candidate['overall'] - sell_rating['overall']
            if gain > best_gain:
                best_gain = gain
                best_buy = candidate

        if best_buy is not None:
            suggestions.append({
                'sell': {
                    'player': sell_player,
                    **sell_rating,
                },
                'buy': best_buy,
                'gain': round(best_gain, 1),
            })

    suggestions.sort(key=lambda x: x['gain'], reverse=True)
    return suggestions[:max_suggestions]
