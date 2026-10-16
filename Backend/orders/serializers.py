from rest_framework import serializers

from catalog.models import City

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

    def validate_city(self, value):
        """Only accept cities from the catalog, stored with their canonical spelling."""
        name = value.strip()
        city = City.objects.filter(name__iexact=name).first()
        if city is None:
            raise serializers.ValidationError("Select a valid city.")
        return city.name
