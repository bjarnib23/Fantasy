from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.exceptions import NotFound
from fpl_data.models import Player, Gameweek
from fpl_data.fetcher import get_entry, get_entry_picks
from teams.rating import rate_squad
from teams.serializers import RatedPlayerSerializer


def _get_gw_context():
    current_gw = Gameweek.objects.filter(is_current=True).first()
    if not current_gw:
        current_gw = Gameweek.objects.filter(is_finished=False).order_by('id').first()

    all_gws = list(Gameweek.objects.order_by('id').values_list('id', flat=True))
    if current_gw:
        idx = list(all_gws).index(current_gw.id) if current_gw.id in all_gws else -1
        upcoming = all_gws[idx + 1: idx + 4] if idx >= 0 else []
        recent = all_gws[max(0, idx - 5): idx]
    else:
        upcoming, recent = [], []

    return upcoming, recent


class TeamView(APIView):
    """GET /api/team/<team_id>/ — fetch team from FPL API and rate each player."""

    def get(self, request, team_id):
        try:
            entry = get_entry(team_id)
        except Exception:
            raise NotFound('FPL team not found')

        current_gw = Gameweek.objects.filter(is_current=True).first()
        if not current_gw:
            return Response({'entry': entry, 'picks': [], 'ratings': []})

        try:
            picks_data = get_entry_picks(team_id, current_gw.id)
        except Exception:
            return Response({'entry': entry, 'picks': [], 'ratings': []})

        player_ids = [p['element'] for p in picks_data.get('picks', [])]
        players = list(Player.objects.filter(id__in=player_ids).select_related('team'))

        upcoming, recent = _get_gw_context()
        rated = rate_squad(players, upcoming, recent)

        serializer = RatedPlayerSerializer(rated, many=True)
        return Response({
            'entry': {
                'id': entry['id'],
                'name': entry['name'],
                'player_first_name': entry['player_first_name'],
                'player_last_name': entry['player_last_name'],
                'summary_overall_points': entry['summary_overall_points'],
                'summary_overall_rank': entry['summary_overall_rank'],
            },
            'picks': picks_data.get('picks', []),
            'ratings': serializer.data,
        })
