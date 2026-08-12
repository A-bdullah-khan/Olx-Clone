from django.contrib.auth import get_user_model
from rest_framework import serializers

from .utils import EMAIL_REGEX, PHONE_REGEX

User = get_user_model()


class RegisterSerializer(serializers.Serializer):
    first_name = serializers.CharField(max_length=150)
    last_name = serializers.CharField(max_length=150)
    email = serializers.CharField(required=False, allow_blank=True, max_length=255)
    phone_number = serializers.CharField(required=False, allow_blank=True, max_length=255)
    password = serializers.CharField(write_only=True, min_length=6)

    def validate_email(self, value):
        value = value.strip()
        if value and not EMAIL_REGEX.match(value):
            raise serializers.ValidationError("Enter a valid email address.")
        return value

    def validate_phone_number(self, value):
        value = value.strip()
        if value and not PHONE_REGEX.match(value):
            raise serializers.ValidationError("Enter a valid phone number.")
        return value

    def validate(self, attrs):
        if not attrs.get("email") and not attrs.get("phone_number"):
            raise serializers.ValidationError({"email": "Provide an email address or phone number."})
        return attrs


class VerifyOTPSerializer(serializers.Serializer):
    email_or_phone = serializers.CharField(max_length=255)
    otp_code = serializers.CharField(max_length=4, min_length=4)


class ResendOTPSerializer(serializers.Serializer):
    email_or_phone = serializers.CharField(max_length=255)


class LoginSerializer(serializers.Serializer):
    email_or_phone = serializers.CharField(max_length=255)
    password = serializers.CharField(write_only=True)


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ["id", "first_name", "last_name", "email", "phone_number", "is_verified"]
