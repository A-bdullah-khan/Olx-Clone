from rest_framework import serializers

from .models import Brand, Category, Location


class CategorySerializer(serializers.ModelSerializer):
    """Recursive serializer: each category nests its own children under `subcategories`."""

    subcategories = serializers.SerializerMethodField()

    class Meta:
        model = Category
        fields = ["id", "name", "slug", "icon_name", "subcategories"]

    def get_subcategories(self, obj):
        return CategorySerializer(obj.children.all(), many=True).data


class LocationSerializer(serializers.ModelSerializer):
    parent_name = serializers.CharField(source="parent.name", read_only=True, default=None)

    class Meta:
        model = Location
        fields = ["id", "name", "slug", "parent", "parent_name"]


class BrandSerializer(serializers.ModelSerializer):
    class Meta:
        model = Brand
        fields = ["id", "name", "slug"]
