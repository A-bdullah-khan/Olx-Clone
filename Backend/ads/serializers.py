from rest_framework import serializers

from .models import Ad


class AdSerializer(serializers.ModelSerializer):
    image = serializers.SerializerMethodField()
    category_name = serializers.CharField(source="category.name", read_only=True, default=None)
    subcategory_name = serializers.CharField(source="subcategory.name", read_only=True, default=None)
    location_name = serializers.CharField(source="location.name", read_only=True, default=None)

    class Meta:
        model = Ad
        fields = [
            "id",
            "title",
            "description",
            "brand",
            "condition",
            "price",
            "image",
            "category_name",
            "subcategory_name",
            "location_name",
            "phone_number",
            "show_phone",
            "status",
            "created_at",
        ]

    def get_image(self, obj):
        # AdImage.Meta.ordering puts the cover image first - list() reuses the
        # prefetch_related("images") cache instead of issuing a fresh query per ad.
        images = list(obj.images.all())
        if not images:
            return None
        request = self.context.get("request")
        url = images[0].image.url
        return request.build_absolute_uri(url) if request else url


class AdCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Ad
        fields = [
            "category",
            "subcategory",
            "brand",
            "condition",
            "title",
            "description",
            "price",
            "location",
            "phone_number",
            "show_phone",
        ]
