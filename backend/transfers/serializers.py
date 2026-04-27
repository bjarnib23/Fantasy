from rest_framework import serializers
from teams.serializers import RatedPlayerSerializer


class TransferSuggestionSerializer(serializers.Serializer):
    sell = RatedPlayerSerializer()
    buy = RatedPlayerSerializer()
    gain = serializers.FloatField()
