from django.db.models import Q
from rest_framework import generics
from rest_framework.pagination import PageNumberPagination
from rest_framework.permissions import IsAuthenticated

from .models import Ad
from .serializers import AdSerializer


class AdSearchPagination(PageNumberPagination):
    page_size = 12
    page_size_query_param = "page_size"
    max_page_size = 48


class AdSearchView(generics.ListAPIView):
    """GET /api/ads/ - public search/browse across active ads.

    Query params: q, location, category (slug), min_price, max_price.
    """

    serializer_class = AdSerializer
    pagination_class = AdSearchPagination

    def get_queryset(self):
        queryset = Ad.objects.filter(status=Ad.STATUS_ACTIVE).select_related("category", "location")
        params = self.request.query_params

        q = params.get("q", "").strip()
        if q:
            queryset = queryset.filter(Q(title__icontains=q) | Q(description__icontains=q))

        location = params.get("location", "").strip()
        if location:
            queryset = queryset.filter(location__name__icontains=location)

        category = params.get("category", "").strip()
        if category:
            # Category selection targets a top-level category from the sidebar, but ads are
            # tagged with a leaf subcategory - match the category itself or any of its children.
            queryset = queryset.filter(Q(category__slug=category) | Q(category__parent__slug=category))

        min_price = self._parse_decimal(params.get("min_price"))
        if min_price is not None:
            queryset = queryset.filter(price__gte=min_price)

        max_price = self._parse_decimal(params.get("max_price"))
        if max_price is not None:
            queryset = queryset.filter(price__lte=max_price)

        return queryset.order_by("-created_at")

    @staticmethod
    def _parse_decimal(value):
        if not value:
            return None
        try:
            return float(value)
        except ValueError:
            return None


class MyAdsView(generics.ListAPIView):
    """GET /api/ads/my-ads/ - ads posted by the authenticated user."""

    serializer_class = AdSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Ad.objects.filter(owner=self.request.user).select_related("category", "location")


class FavoritesView(generics.ListAPIView):
    """GET /api/ads/favorites/ - ads the authenticated user has favorited."""

    serializer_class = AdSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return (
            Ad.objects.filter(favorited_by__user=self.request.user)
            .select_related("category", "location")
            .order_by("-favorited_by__created_at")
        )
