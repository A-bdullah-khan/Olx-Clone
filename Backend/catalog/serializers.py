from django.utils.text import slugify
from rest_framework import serializers

from .models import Brand, Category, City


class CategorySerializer(serializers.ModelSerializer):
    """Recursive serializer: each category nests its own children under `subcategories`."""

    subcategories = serializers.SerializerMethodField()

    class Meta:
        model = Category
        fields = ["id", "name", "slug", "icon_name", "subcategories"]

    def get_subcategories(self, obj):
        return CategorySerializer(obj.children.all(), many=True).data


class CitySerializer(serializers.ModelSerializer):
    """`slug` is derived on the fly (City has no slug column) so the frontend's
    slug-based city search/filtering keeps working unchanged."""

    slug = serializers.SerializerMethodField()
    state_name = serializers.CharField(source="state.name", read_only=True)

    class Meta:
        model = City
        fields = ["id", "name", "slug", "state_name"]

    def get_slug(self, obj):
        return slugify(obj.name)


class BrandSerializer(serializers.ModelSerializer):
    class Meta:
        model = Brand
        fields = ["id", "name", "slug"]
