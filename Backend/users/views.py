import logging
import os

from django.conf import settings
from django.contrib.auth import get_user_model
from django.core.mail import send_mail
from google.auth.transport import requests as google_requests
from google.oauth2 import id_token as google_id_token
from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken

from .models import OTPVerification
from .serializers import (
    LoginSerializer,
    RegisterSerializer,
    ResendOTPSerializer,
    UserSerializer,
    VerifyOTPSerializer,
)
from .utils import get_identifier_field

User = get_user_model()
logger = logging.getLogger(__name__)


def issue_tokens_for_user(user):
    refresh = RefreshToken.for_user(user)
    return {"refresh": str(refresh), "access": str(refresh.access_token)}


def get_or_create_social_user(email, first_name, last_name):
    """Look up (or create) a user by verified social-provider email. Only ever
    called after the provider's token has been cryptographically verified."""
    user, created = User.objects.get_or_create(
        email=email,
        defaults={
            "first_name": first_name,
            "last_name": last_name,
            "is_verified": True,
        },
    )
    if created:
        user.set_unusable_password()
        user.save(update_fields=["password"])
    elif not user.is_verified:
        user.is_verified = True
        user.save(update_fields=["is_verified"])
    return user


def dispatch_otp(user, identifier):
    """Invalidate any pending codes for this identifier and send a fresh one."""
    OTPVerification.objects.filter(user_identifier=identifier, is_used=False).update(is_used=True)
    otp = OTPVerification.objects.create(user_identifier=identifier, otp_code=OTPVerification.generate_code())

    # Terminal visibility during development, regardless of delivery channel.
    print(f"=== OTP CODE FOR {identifier}: {otp.otp_code} ===")

    message = (
        f"Your verification code is {otp.otp_code}. It expires in {settings.OTP_EXPIRY_MINUTES} minutes."
    )
    if user.email:
        send_mail(
            subject="Your verification code",
            message=message,
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[user.email],
            fail_silently=False,
        )
    else:
        # No SMS gateway configured yet - log the code so it's visible in dev.
        print(f"[SMS OTP] {identifier}: {message}")

    return otp


class RegisterView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        identifier = data.get("email") or data.get("phone_number")
        field = "email" if data.get("email") else "phone_number"

        existing_user = User.objects.filter(**{field: identifier}).first()

        if existing_user and existing_user.is_verified:
            label = "email" if field == "email" else "phone number"
            return Response(
                {"error": f"User with this {label} already exists. Please log in."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if existing_user:
            # Unverified user retrying signup - refresh their details rather than rejecting.
            existing_user.first_name = data["first_name"]
            existing_user.last_name = data["last_name"]
            existing_user.set_password(data["password"])
            existing_user.save(update_fields=["first_name", "last_name", "password"])
            user = existing_user
        else:
            user = User.objects.create_user(
                password=data["password"],
                first_name=data["first_name"],
                last_name=data["last_name"],
                **{field: identifier},
            )

        dispatch_otp(user, identifier)

        return Response(
            {"detail": "Registration successful. Verification code sent.", "email_or_phone": identifier},
            status=status.HTTP_201_CREATED,
        )


class VerifyOTPView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = VerifyOTPSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        identifier = serializer.validated_data["email_or_phone"].strip()
        code = serializer.validated_data["otp_code"]

        field = get_identifier_field(identifier)
        try:
            user = User.objects.get(**{field: identifier})
        except User.DoesNotExist:
            return Response(
                {"detail": "No account found for this email or phone number."},
                status=status.HTTP_404_NOT_FOUND,
            )

        otp = OTPVerification.objects.filter(user_identifier=identifier, is_used=False).first()
        if not otp or otp.otp_code != code:
            return Response({"detail": "Invalid verification code."}, status=status.HTTP_400_BAD_REQUEST)
        if otp.is_expired():
            return Response({"detail": "Verification code has expired."}, status=status.HTTP_400_BAD_REQUEST)

        otp.is_used = True
        otp.save(update_fields=["is_used"])

        user.is_verified = True
        user.save(update_fields=["is_verified"])

        return Response(
            {
                "detail": "Account verified.",
                "user": UserSerializer(user).data,
                "tokens": issue_tokens_for_user(user),
            },
            status=status.HTTP_200_OK,
        )


class ResendOTPView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = ResendOTPSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        identifier = serializer.validated_data["email_or_phone"].strip()
        field = get_identifier_field(identifier)

        try:
            user = User.objects.get(**{field: identifier})
        except User.DoesNotExist:
            return Response(
                {"detail": "No account found for this email or phone number."},
                status=status.HTTP_404_NOT_FOUND,
            )

        dispatch_otp(user, identifier)
        return Response({"detail": "Verification code resent."}, status=status.HTTP_200_OK)


class LoginView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        identifier = serializer.validated_data["email_or_phone"].strip()
        password = serializer.validated_data["password"]

        field = get_identifier_field(identifier)
        try:
            user = User.objects.get(**{field: identifier})
        except User.DoesNotExist:
            return Response({"detail": "Invalid credentials."}, status=status.HTTP_401_UNAUTHORIZED)

        if not user.check_password(password):
            return Response({"detail": "Invalid credentials."}, status=status.HTTP_401_UNAUTHORIZED)

        if not user.is_active:
            return Response({"detail": "This account has been disabled."}, status=status.HTTP_403_FORBIDDEN)

        if not user.is_verified:
            return Response(
                {"detail": "Account not verified. Please verify your email or phone number."},
                status=status.HTTP_403_FORBIDDEN,
            )

        return Response(
            {
                "detail": "Login successful.",
                "user": UserSerializer(user).data,
                "tokens": issue_tokens_for_user(user),
            },
            status=status.HTTP_200_OK,
        )


class GoogleAuthView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        google_client_id = getattr(settings, "GOOGLE_CLIENT_ID", None) or os.getenv("GOOGLE_CLIENT_ID")
        if not google_client_id:
            return Response(
                {"error": "Google Sign-In is not configured on the server."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        token = request.data.get("token")
        if not token:
            return Response({"error": "token is required."}, status=status.HTTP_400_BAD_REQUEST)

        try:
            # Verification happens first; no DB query runs unless this succeeds.
            # clock_skew_in_seconds tolerates minor drift between this server's
            # clock and Google's, so a slightly-early/late token isn't rejected.
            idinfo = google_id_token.verify_oauth2_token(
                token,
                google_requests.Request(),
                google_client_id,
                clock_skew_in_seconds=10,
            )
        except Exception as e:  # broad on purpose - surfaces the real failure reason while debugging
            logger.exception("Google token verification failed")
            return Response(
                {"error": f"Token verification failed: {str(e)}"}, status=status.HTTP_400_BAD_REQUEST
            )

        if idinfo.get("iss") not in ("accounts.google.com", "https://accounts.google.com"):
            return Response({"error": "Invalid Google token issuer."}, status=status.HTTP_400_BAD_REQUEST)

        email = idinfo.get("email")
        if not email or not idinfo.get("email_verified"):
            return Response(
                {"error": "Google account has no verified email address."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        user = get_or_create_social_user(
            email=email,
            first_name=idinfo.get("given_name", ""),
            last_name=idinfo.get("family_name", ""),
        )

        return Response(
            {
                "detail": "Google sign-in successful.",
                "user": UserSerializer(user).data,
                "tokens": issue_tokens_for_user(user),
            },
            status=status.HTTP_200_OK,
        )
