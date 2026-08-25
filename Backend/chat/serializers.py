from rest_framework import serializers

from .models import Conversation, Message


def display_name(user):
    name = f"{user.first_name} {user.last_name}".strip()
    return name or user.email or user.phone_number or "OLX User"


class MessageSerializer(serializers.ModelSerializer):
    sender_name = serializers.SerializerMethodField()

    class Meta:
        model = Message
        fields = ["id", "conversation", "sender", "sender_name", "text", "is_read", "created_at"]
        read_only_fields = ["id", "sender", "sender_name", "is_read", "created_at"]

    def get_sender_name(self, obj):
        return display_name(obj.sender)


class ConversationSerializer(serializers.ModelSerializer):
    """Serializes a conversation from the perspective of the requesting user (context["request"])."""

    ad_id = serializers.IntegerField(source="ad.id", read_only=True)
    ad_title = serializers.CharField(source="ad.title", read_only=True)
    ad_price = serializers.DecimalField(source="ad.price", max_digits=12, decimal_places=2, read_only=True)
    ad_image = serializers.SerializerMethodField()
    other_user = serializers.SerializerMethodField()
    last_message = serializers.SerializerMethodField()
    unread_count = serializers.SerializerMethodField()

    class Meta:
        model = Conversation
        fields = [
            "id",
            "ad_id",
            "ad_title",
            "ad_price",
            "ad_image",
            "other_user",
            "last_message",
            "unread_count",
            "updated_at",
        ]

    def get_ad_image(self, obj):
        # AdImage.Meta.ordering puts the cover image first.
        images = list(obj.ad.images.all())
        if not images:
            return None
        request = self.context.get("request")
        url = images[0].image.url
        return request.build_absolute_uri(url) if request else url

    def get_other_user(self, obj):
        request = self.context.get("request")
        current_id = request.user.id if request else None
        other = obj.seller if current_id == obj.buyer_id else obj.buyer
        return {"id": other.id, "name": display_name(other)}

    def get_last_message(self, obj):
        messages = list(obj.messages.all())
        if not messages:
            return None
        last = messages[-1]
        return {"text": last.text, "created_at": last.created_at, "sender_id": last.sender_id}

    def get_unread_count(self, obj):
        request = self.context.get("request")
        if not request:
            return 0
        return sum(1 for m in obj.messages.all() if not m.is_read and m.sender_id != request.user.id)
