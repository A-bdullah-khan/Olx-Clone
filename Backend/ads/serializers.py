from rest_framework import serializers

from .models import Ad


class AdSerializer(serializers.ModelSerializer):
    image = serializers.SerializerMethodField()
    images = serializers.SerializerMethodField()
    category_name = serializers.CharField(source="category.name", read_only=True, default=None)
    subcategory_name = serializers.CharField(source="subcategory.name", read_only=True, default=None)
    location_name = serializers.CharField(source="location.name", read_only=True, default=None)
    owner_id = serializers.IntegerField(source="user_id", read_only=True)
    owner_name = serializers.SerializerMethodField()
    is_favorite = serializers.SerializerMethodField()
    phone_number = serializers.SerializerMethodField()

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
            "images",
            "category_name",
            "subcategory_name",
            "location_name",
            "phone_number",
            "show_phone",
            "status",
            "owner_id",
            "owner_name",
            "is_favorite",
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

    def get_images(self, obj):
        request = self.context.get("request")
        urls = [image.image.url for image in obj.images.all()]
        return [request.build_absolute_uri(url) if request else url for url in urls]

    def get_owner_name(self, obj):
        name = f"{obj.user.first_name} {obj.user.last_name}".strip()
        return name or obj.user.email or obj.user.phone_number or "OLX User"

    def get_is_favorite(self, obj):
        # List views prefetch this user's own Favorite row via `prefetched_favorites`
        # (see ads/views.py) so this avoids one EXISTS query per ad on that path.
        if hasattr(obj, "prefetched_favorites"):
            return bool(obj.prefetched_favorites)
        request = self.context.get("request")
        if not request or not request.user.is_authenticated:
            return False
        return obj.favorited_by.filter(user_id=request.user.id).exists()

    def get_phone_number(self, obj):
        # Mask the seller's number in the API response itself (not just the UI) when
        # they've opted to hide it - the owner can still see their own number.
        request = self.context.get("request")
        is_owner = bool(request and request.user.is_authenticated and request.user.id == obj.user_id)
        if obj.show_phone or is_owner:
            return obj.phone_number
        return None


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

    def validate_price(self, value):
        if value < 0:
            raise serializers.ValidationError("Price cannot be negative.")
        return value

    def validate(self, attrs):
        subcategory = attrs.get("subcategory")
        category = attrs.get("category")
        if subcategory and (not category or subcategory.parent_id != category.id):
            raise serializers.ValidationError(
                {"subcategory": "Subcategory does not belong to the selected category."}
            )
        return attrs


class AdStatusUpdateSerializer(serializers.ModelSerializer):
    """The ad's owner may only toggle between Active and Sold - not Expired, which is system-managed."""

    class Meta:
        model = Ad
        fields = ["status"]

    def validate_status(self, value):
        if value not in (Ad.STATUS_ACTIVE, Ad.STATUS_SOLD):
            raise serializers.ValidationError("Status must be 'active' or 'sold'.")
        return value
