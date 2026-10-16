from django.core.cache import cache
from django.db import DatabaseError
from rest_framework import generics
from rest_framework.response import Response

from .models import Brand, Category, City
from .serializers import BrandSerializer, CategorySerializer, CitySerializer

CATEGORY_CACHE_KEY = "catalog:categories"
CATEGORY_CACHE_TIMEOUT = 300  # seconds


def _filter_by_state(queryset, value):
    """Narrow cities to one state given either its numeric id or its name (case-insensitive)."""
    value = value.strip()
    if not value:
        return queryset
    if value.isdigit():
        return queryset.filter(state_id=int(value))
    return queryset.filter(state__name__iexact=value)


class LocationListView(generics.ListAPIView):
    """GET /api/locations/ - flat list of cities.

    Optional filters (combinable):
      ?state=<id|name>   - cities in that state
      ?parent=<id|name>  - alias of `state`, matching the frontend's fetchLocations()
      ?type=city         - accepted for compatibility; any other type yields an empty list,
                           since this endpoint only serves cities
    Unknown or malformed values return an empty list rather than an error.
    """

    serializer_class = CitySerializer

    def get_queryset(self):
        params = self.request.query_params
        queryset = City.objects.select_related("state")

        location_type = params.get("type", "").strip()
        if location_type and location_type.lower() != "city":
            return queryset.none()

        for key in ("state", "parent"):
            value = params.get(key)
            if value is not None:
                queryset = _filter_by_state(queryset, value)

        return queryset


class CategoryListView(generics.ListAPIView):
    """GET /api/categories/ - top-level categories, each with nested subcategories.

    Never 500s on a transient DB hiccup: a successful response is cached, and if the
    query fails (connection drop, DB restart, etc.) the last-known-good cache is served
    instead - falling back to an empty list only if there's no cache yet either.
    """

    serializer_class = CategorySerializer

    def list(self, request, *args, **kwargs):
        try:
            # CategorySerializer recurses into each subcategory's own `.children.all()` -
            # prefetch that second level too, or it turns into one query per subcategory.
            queryset = Category.objects.filter(parent__isnull=True).prefetch_related("children__children")
            data = self.get_serializer(queryset, many=True).data
            cache.set(CATEGORY_CACHE_KEY, data, CATEGORY_CACHE_TIMEOUT)
            return Response(data)
        except DatabaseError:
            return Response(cache.get(CATEGORY_CACHE_KEY) or [])


class BrandListView(generics.ListAPIView):
    """GET /api/brands/?subcategory_id=<id> - brands for a leaf subcategory (e.g. Mobile Phones).

    subcategory_id takes priority when present. category_id is accepted as a fallback,
    returning the union of brands across all of that top-level category's subcategories.
    A subcategory with no brands assigned simply returns an empty list.
    """

    serializer_class = BrandSerializer

    def get_queryset(self):
        params = self.request.query_params
        subcategory_id = params.get("subcategory_id")

        if subcategory_id:
            return Brand.objects.filter(subcategory_id=subcategory_id)

        category_id = params.get("category_id")
        if category_id:
            return Brand.objects.filter(subcategory__parent_id=category_id)

        return Brand.objects.none()
