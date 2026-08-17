from rest_framework import serializers

from .models import Ad


class AdSerializer(serializers.ModelSerializer):
    image = serializers.SerializerMethodField()
    category_name = serializers.CharField(source="category.name", read_only=True, default=None)
    location_name = serializers.CharField(source="location.name", read_only=True, default=None)

    class Meta:
        model = Ad
        fields = [
            "id",
            "title",
            "description",
            "price",
            "image",
            "category_name",
            "location_name",
            "status",
            "created_at",
        ]

    def get_image(self, obj):
        if not obj.image:
            return None
        request = self.context.get("request")
        return request.build_absolute_uri(obj.image.url) if request else obj.image.url
