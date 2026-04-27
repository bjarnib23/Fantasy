from django.urls import path
from transfers.views import TransferView

urlpatterns = [
    path('transfers/<int:team_id>/', TransferView.as_view(), name='transfers'),
]

