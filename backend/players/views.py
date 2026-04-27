from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.exceptions import NotFound
from fpl_data.models import Player
from players.serializers import PlayerDetailSerializer, PlayerListSerializer
from teams.rating import rate_player
from teams.views import _get_gw_context


class PlayerListView(APIView):
    """GET /api/players/?position=<1-4>&team=<id>"""

    def get(self, request):
        qs = Player.objects.select_related('team').order_by('-total_points')

        position = request.query_params.get('position')
        if position:
            qs = qs.filter(position=position)

        team = request.query_params.get('team')
        if team:
            qs = qs.filter(team_id=team)

        serializer = PlayerListSerializer(qs, many=True)
        return Response(serializer.data)


class PlayerDetailView(APIView):
    """GET /api/players/<player_id>/"""

    def get(self, request, player_id):
        try:
            player = Player.objects.prefetch_related('history__gameweek').select_related('team').get(id=player_id)
        except Player.DoesNotExist:
            raise NotFound('Player not found')

        upcoming, recent = _get_gw_context()
        rating = rate_player(player, upcoming, recent)

        data = PlayerDetailSerializer(player).data
        data['rating'] = rating
        return Response(data)
