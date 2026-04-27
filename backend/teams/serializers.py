from rest_framework import serializers
from fpl_data.models import Player, PremTeam


class PremTeamSerializer(serializers.ModelSerializer):
    class Meta:
        model = PremTeam
        fields = ['id', 'name', 'short_name']


class PlayerSummarySerializer(serializers.ModelSerializer):
    price = serializers.FloatField()
    team_short = serializers.CharField(source='team.short_name')

    class Meta:
        model = Player
        fields = [
            'id', 'web_name', 'first_name', 'second_name',
            'position', 'price', 'total_points', 'form',
            'selected_by_percent', 'ict_index', 'team_short',
        ]


class RatedPlayerSerializer(serializers.Serializer):
    player = PlayerSummarySerializer()
    overall = serializers.FloatField()
    components = serializers.DictField(child=serializers.FloatField())
