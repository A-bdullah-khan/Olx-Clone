from django.urls import path

from .views import AdCreateView, AdSearchView, FavoritesView, MyAdsView

urlpatterns = [
    path("", AdSearchView.as_view(), name="ad-search"),
    path("create/", AdCreateView.as_view(), name="ad-create"),
    path("my-ads/", MyAdsView.as_view(), name="ad-my-ads"),
    path("favorites/", FavoritesView.as_view(), name="ad-favorites"),
]
