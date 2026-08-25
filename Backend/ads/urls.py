from django.urls import path

from .views import (
    AdCreateView,
    AdDetailView,
    AdSearchView,
    AdStatusUpdateView,
    FavoritesView,
    FavoriteToggleView,
    MyAdsView,
)

urlpatterns = [
    path("", AdSearchView.as_view(), name="ad-search"),
    path("create/", AdCreateView.as_view(), name="ad-create"),
    path("my-ads/", MyAdsView.as_view(), name="ad-my-ads"),
    path("favorites/", FavoritesView.as_view(), name="ad-favorites"),
    path("<int:pk>/", AdDetailView.as_view(), name="ad-detail"),
    path("<int:pk>/favorite/", FavoriteToggleView.as_view(), name="ad-favorite-toggle"),
    path("<int:pk>/status/", AdStatusUpdateView.as_view(), name="ad-status-update"),
]
