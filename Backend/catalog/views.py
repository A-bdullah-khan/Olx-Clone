from rest_framework import generics

from .models import Category, Location
from .serializers import CategorySerializer, LocationSerializer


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
