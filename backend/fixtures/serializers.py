from rest_framework import serializers
from fpl_data.models import Fixture, Gameweek

FDR_COLORS = {1: '#257d4a', 2: '#56c25c', 3: '#e7c23a', 4: '#e05e1b', 5: '#a0120c'}


class FixtureSerializer(serializers.ModelSerializer):
    home_team_name = serializers.CharField(source='home_team.name')
    home_team_short = serializers.CharField(source='home_team.short_name')
    away_team_name = serializers.CharField(source='away_team.name')
    away_team_short = serializers.CharField(source='away_team.short_name')
    gameweek_id = serializers.IntegerField(source='gameweek.id')
    gameweek_name = serializers.CharField(source='gameweek.name')

    class Meta:
        model = Fixture
        fields = [
            'id', 'gameweek_id', 'gameweek_name',
            'home_team_name', 'home_team_short',
            'away_team_name', 'away_team_short',
            'team_h_difficulty', 'team_a_difficulty',
            'kickoff_time', 'finished', 'team_h_score', 'team_a_score', 'is_blank', 'is_double',
        ]


class TeamFixtureSerializer(serializers.Serializer):
    gameweek_id = serializers.IntegerField()
    gameweek_name = serializers.CharField()
    opponent_short = serializers.CharField()
    is_home = serializers.BooleanField()
    fdr = serializers.IntegerField()
    fdr_color = serializers.CharField()
    kickoff_time = serializers.DateTimeField(allow_null=True)


class GameweekSerializer(serializers.ModelSerializer):
    class Meta:
        model = Gameweek
        fields = [
            'id', 'name', 'deadline_time', 'is_current',
            'is_finished', 'average_entry_score', 'highest_score',
        ]
