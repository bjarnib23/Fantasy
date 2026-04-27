from django.urls import path, include

urlpatterns = [
    path('api/', include('teams.urls')),
    path('api/', include('players.urls')),
    path('api/', include('transfers.urls')),
    path('api/', include('fixtures.urls')),
]
