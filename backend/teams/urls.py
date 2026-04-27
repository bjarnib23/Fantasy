from django.urls import path
from teams.views import TeamView

urlpatterns = [
    path('team/<int:team_id>/', TeamView.as_view(), name='team-detail'),
]
