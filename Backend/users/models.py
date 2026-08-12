import random
from datetime import timedelta

from django.conf import settings
from django.contrib.auth.models import AbstractUser
from django.db import models
from django.utils import timezone

from .managers import CustomUserManager

OTP_LENGTH = 4


class CustomUser(AbstractUser):
    username = None
    email = models.EmailField(unique=True, null=True, blank=True)
    phone_number = models.CharField(max_length=20, unique=True, null=True, blank=True)
    is_verified = models.BooleanField(default=False)

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = []

    objects = CustomUserManager()

    def __str__(self):
        return self.email or self.phone_number or str(self.pk)


class OTPVerification(models.Model):
    user_identifier = models.CharField(max_length=255, db_index=True)
    otp_code = models.CharField(max_length=OTP_LENGTH)
    created_at = models.DateTimeField(auto_now_add=True)
    is_used = models.BooleanField(default=False)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.user_identifier} - {self.otp_code}"

    def is_expired(self):
        lifetime = timedelta(minutes=settings.OTP_EXPIRY_MINUTES)
        return timezone.now() > self.created_at + lifetime

    @staticmethod
    def generate_code():
        return f"{random.randint(0, 10**OTP_LENGTH - 1):0{OTP_LENGTH}d}"
