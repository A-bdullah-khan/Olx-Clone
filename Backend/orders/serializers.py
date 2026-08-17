from rest_framework import serializers

from .models import Address, PaymentMethod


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


class PaymentMethodSerializer(serializers.ModelSerializer):
    class Meta:
        model = PaymentMethod
        fields = ["id", "card_holder_name", "brand", "last4", "expiry_month", "expiry_year", "created_at"]
