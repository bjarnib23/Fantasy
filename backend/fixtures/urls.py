from django.urls import path
from fixtures.views import FixtureListView, TeamFixtureCalendarView, GameweekListView, CurrentGameweekView

urlpatterns = [
    path('fixtures/', FixtureListView.as_view(), name='fixture-list'),
    path('fixtures/team/<int:team_id>/', TeamFixtureCalendarView.as_view(), name='team-fixture-calendar'),
    path('gameweeks/', GameweekListView.as_view(), name='gameweek-list'),
    path('gameweeks/current/', CurrentGameweekView.as_view(), name='gameweek-current'),
]

