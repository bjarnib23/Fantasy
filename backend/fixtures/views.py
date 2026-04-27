from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.exceptions import NotFound
from fpl_data.models import Fixture, Gameweek, PremTeam
from fixtures.serializers import FixtureSerializer, TeamFixtureSerializer, GameweekSerializer, FDR_COLORS


class FixtureListView(APIView):
    """GET /api/fixtures/?gameweek=<id>"""

    def get(self, request):
        qs = Fixture.objects.select_related(
            'home_team', 'away_team', 'gameweek'
        ).order_by('gameweek_id', 'kickoff_time')

        gw = request.query_params.get('gameweek')
        if gw:
            qs = qs.filter(gameweek_id=gw)

        serializer = FixtureSerializer(qs, many=True)
        return Response(serializer.data)


class TeamFixtureCalendarView(APIView):
    """GET /api/fixtures/team/<team_id>/?next=5"""

    def get(self, request, team_id):
        try:
            PremTeam.objects.get(id=team_id)
        except PremTeam.DoesNotExist:
            raise NotFound('Team not found')

        next_n = int(request.query_params.get('next', 5))
        current_gw = Gameweek.objects.filter(is_current=True).first()
        if not current_gw:
            current_gw = Gameweek.objects.filter(is_finished=False).order_by('id').first()

        upcoming_gw_ids = list(
            Gameweek.objects.filter(
                id__gte=current_gw.id if current_gw else 1,
                is_finished=False,
            ).order_by('id').values_list('id', flat=True)[:next_n]
        )

        fixtures = Fixture.objects.filter(
            gameweek_id__in=upcoming_gw_ids,
        ).filter(
            home_team_id=team_id
        ) | Fixture.objects.filter(
            gameweek_id__in=upcoming_gw_ids,
        ).filter(
            away_team_id=team_id
        )
        fixtures = fixtures.select_related('home_team', 'away_team', 'gameweek').order_by('gameweek_id')

        result = []
        for f in fixtures:
            is_home = f.home_team_id == team_id
            fdr = f.team_h_difficulty if is_home else f.team_a_difficulty
            opponent = f.away_team if is_home else f.home_team
            result.append({
                'gameweek_id': f.gameweek_id,
                'gameweek_name': f.gameweek.name,
                'opponent_short': opponent.short_name,
                'is_home': is_home,
                'fdr': fdr,
                'fdr_color': FDR_COLORS.get(fdr, '#e7c23a'),
                'kickoff_time': f.kickoff_time,
            })

        serializer = TeamFixtureCalendarView._serializer_class(result, many=True)
        return Response(serializer.data)

    _serializer_class = TeamFixtureSerializer


class GameweekListView(APIView):
    """GET /api/gameweeks/"""

    def get(self, request):
        gws = Gameweek.objects.order_by('id')
        serializer = GameweekSerializer(gws, many=True)
        return Response(serializer.data)


class CurrentGameweekView(APIView):
    """GET /api/gameweeks/current/"""

    def get(self, request):
        gw = Gameweek.objects.filter(is_current=True).first()
        if not gw:
            gw = Gameweek.objects.filter(is_finished=False).order_by('id').first()
        if not gw:
            raise NotFound('No active gameweek')
        return Response(GameweekSerializer(gw).data)
