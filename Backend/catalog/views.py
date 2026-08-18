from rest_framework import generics

from .models import Brand, Category, Location
from .serializers import BrandSerializer, CategorySerializer, LocationSerializer


class LocationListView(generics.ListAPIView):
    """GET /api/locations/ - flat list, optionally filtered with ?parent=<id>."""

    serializer_class = LocationSerializer

    def get_queryset(self):
        queryset = Location.objects.select_related("parent").all()
        parent_id = self.request.query_params.get("parent")
        if parent_id is not None:
            queryset = queryset.filter(parent_id=parent_id)
        return queryset


class CategoryListView(generics.ListAPIView):
    """GET /api/categories/ - top-level categories, each with nested subcategories."""

    serializer_class = CategorySerializer
    queryset = Category.objects.filter(parent__isnull=True).prefetch_related("children")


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
