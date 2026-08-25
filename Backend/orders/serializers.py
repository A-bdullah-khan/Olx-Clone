from rest_framework import serializers

from .models import Address


class AddressSerializer(serializers.ModelSerializer):
    class Meta:
        model = Address
        fields = [
            "id",
            "full_name",
            "phone_number",
            "address_line1",
            "address_line2",
            "city",
            "postal_code",
            "country",
            "is_default",
            "created_at",
        ]
