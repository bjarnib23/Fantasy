from rest_framework import serializers
from fpl_data.models import Player, PlayerHistory


class PlayerHistorySerializer(serializers.ModelSerializer):
    gameweek_name = serializers.CharField(source='gameweek.name')

    class Meta:
        model = PlayerHistory
        fields = [
            'gameweek_name', 'total_points', 'minutes',
            'goals_scored', 'assists', 'clean_sheets', 'bonus',
            'value', 'goals_conceded', 'saves',
            'yellow_cards', 'red_cards',
        ]


class PlayerDetailSerializer(serializers.ModelSerializer):
    price = serializers.FloatField()
    team_id = serializers.IntegerField(source='team.id')
    team_name = serializers.CharField(source='team.name')
    team_short = serializers.CharField(source='team.short_name')
    history = PlayerHistorySerializer(many=True)

    class Meta:
        model = Player
        fields = [
            'id', 'first_name', 'second_name', 'web_name',
            'position', 'price', 'total_points', 'form',
            'selected_by_percent', 'ict_index', 'influence',
            'creativity', 'threat',
            'goals_scored', 'assists', 'clean_sheets', 'bonus',
            'minutes', 'goals_conceded', 'saves',
            'yellow_cards', 'red_cards',
            'team_id', 'team_name', 'team_short',
            'history',
        ]


class PlayerListSerializer(serializers.ModelSerializer):
    price = serializers.FloatField()
    team_id = serializers.IntegerField(source='team.id')
    team_short = serializers.CharField(source='team.short_name')

    class Meta:
        model = Player
        fields = [
            'id', 'web_name', 'position', 'price',
            'total_points', 'form', 'selected_by_percent',
            'ict_index', 'team_id', 'team_short',
        ]
