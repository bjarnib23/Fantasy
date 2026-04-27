from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.exceptions import NotFound
from fpl_data.models import Player, Gameweek
from fpl_data.fetcher import get_entry_picks
from teams.views import _get_gw_context
from transfers.recommender import recommend_transfers
from transfers.serializers import TransferSuggestionSerializer


class TransferView(APIView):
    """GET /api/transfers/<team_id>/?budget=0.0"""

    def get(self, request, team_id):
        current_gw = Gameweek.objects.filter(is_current=True).first()
        if not current_gw:
            return Response([])

        try:
            picks_data = get_entry_picks(team_id, current_gw.id)
        except Exception:
            raise NotFound('Could not fetch picks for this team')

        player_ids = [p['element'] for p in picks_data.get('picks', [])]
        current_players = list(Player.objects.filter(id__in=player_ids).select_related('team'))

        try:
            budget = float(request.query_params.get('budget', 0))
        except ValueError:
            budget = 0.0

        upcoming, recent = _get_gw_context()
        suggestions = recommend_transfers(current_players, budget, upcoming, recent)

        serializer = TransferSuggestionSerializer(suggestions, many=True)
        return Response(serializer.data)
