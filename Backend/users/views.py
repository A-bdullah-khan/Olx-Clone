import logging
import os

from django.conf import settings
from django.contrib.auth import get_user_model
from django.core.mail import send_mail
from django.db import transaction
from django.utils import timezone
from google.auth.transport import requests as google_requests
from google.oauth2 import id_token as google_id_token
from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken

from .models import CustomUser, OTPVerification
from .serializers import (
    LoginSerializer,
    RegisterSerializer,
    ResendOTPSerializer,
    UserSerializer,
    VerifyOTPSerializer,
)
from .utils import (
    OTP_MAX_FAILED_ATTEMPTS,
    OTP_RESEND_COOLDOWN_SECONDS,
    generate_otp_code,
    get_identifier_field,
    log_otp_for_development,
    otp_codes_match,
)

User = get_user_model()
logger = logging.getLogger(__name__)


def issue_tokens_for_user(user: CustomUser) -> dict[str, str]:
    """Return a fresh SimpleJWT refresh/access token pair for `user`."""
    refresh = RefreshToken.for_user(user)
    return {"refresh": str(refresh), "access": str(refresh.access_token)}


def get_or_create_social_user(email: str, first_name: str, last_name: str) -> CustomUser:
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


def dispatch_otp(user: CustomUser, identifier: str) -> OTPVerification:
    """Invalidate any pending codes for this identifier and send a fresh one."""
    with transaction.atomic():
        OTPVerification.objects.filter(user_identifier=identifier, is_used=False).update(is_used=True)
        otp = OTPVerification.objects.create(user_identifier=identifier, otp_code=generate_otp_code())

    log_otp_for_development(identifier, otp.otp_code)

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
        # No SMS gateway configured yet. The code itself is only ever shown via
        # log_otp_for_development (DEBUG only) - never written to production logs.
        logger.warning("No SMS gateway configured; OTP for %s was not delivered.", identifier)

    return otp


def resend_cooldown_remaining(identifier: str) -> int:
    """Seconds left before another code may be sent to `identifier`, or 0 if it may be sent now."""
    latest = OTPVerification.objects.filter(user_identifier=identifier).first()
    if not latest:
        return 0
    elapsed = (timezone.now() - latest.created_at).total_seconds()
    return max(0, int(OTP_RESEND_COOLDOWN_SECONDS - elapsed))


class RegisterView(APIView):
    permission_classes = [AllowAny]

    def post(self, request: Request) -> Response:
        """Create (or refresh an unverified) account and send it a verification code."""
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        identifier = data.get("email") or data.get("phone_number")
        field = "email" if data.get("email") else "phone_number"

        existing_user = User.objects.filter(**{field: identifier}).first()

        if existing_user and existing_user.is_verified:
            label = "email" if field == "email" else "phone number"
            return Response(
                {"detail": f"User with this {label} already exists. Please log in."},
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

    def post(self, request: Request) -> Response:
        """Check a submitted code against the identifier's latest pending OTP.

        Expired codes are rejected before the code itself is compared, so an expired
        guess never reveals whether it was correct. Each wrong guess is counted, and the
        code is burned once OTP_MAX_FAILED_ATTEMPTS is reached. The row is locked for the
        whole check so concurrent guesses can't slip past the attempt limit.
        """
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

        with transaction.atomic():
            otp = (
                OTPVerification.objects.select_for_update()
                .filter(user_identifier=identifier, is_used=False)
                .first()
            )
            if not otp:
                return Response({"detail": "Invalid verification code."}, status=status.HTTP_400_BAD_REQUEST)

            if otp.is_expired():
                otp.is_used = True
                otp.save(update_fields=["is_used"])
                return Response(
                    {"detail": "Verification code has expired. Please request a new one."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            if not otp_codes_match(code, otp.otp_code):
                otp.failed_attempts += 1
                if otp.failed_attempts >= OTP_MAX_FAILED_ATTEMPTS:
                    otp.is_used = True
                    otp.save(update_fields=["failed_attempts", "is_used"])
                    return Response(
                        {"detail": "Too many incorrect attempts. Please request a new code."},
                        status=status.HTTP_429_TOO_MANY_REQUESTS,
                    )
                otp.save(update_fields=["failed_attempts"])
                return Response({"detail": "Invalid verification code."}, status=status.HTTP_400_BAD_REQUEST)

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

    def post(self, request: Request) -> Response:
        """Send a new code (invalidating all earlier ones), at most once per cooldown window."""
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

        wait_seconds = resend_cooldown_remaining(identifier)
        if wait_seconds:
            return Response(
                {"detail": f"Please wait {wait_seconds} seconds before requesting a new code."},
                status=status.HTTP_429_TOO_MANY_REQUESTS,
            )

        dispatch_otp(user, identifier)
        return Response({"detail": "Verification code resent."}, status=status.HTTP_200_OK)


class LoginView(APIView):
    permission_classes = [AllowAny]

    def post(self, request: Request) -> Response:
        """Authenticate with email-or-phone and password; only verified, active accounts get tokens."""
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

    def post(self, request: Request) -> Response:
        """Verify a Google ID token and sign the matching user in, creating them if needed."""
        google_client_id = getattr(settings, "GOOGLE_CLIENT_ID", None) or os.getenv("GOOGLE_CLIENT_ID")
        if not google_client_id:
            return Response(
                {"detail": "Google Sign-In is not configured on the server."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        token = request.data.get("token")
        if not token:
            return Response({"detail": "token is required."}, status=status.HTTP_400_BAD_REQUEST)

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
        except Exception:  # broad on purpose - any failure means the token can't be trusted
            # Full reason goes to the server log only; the client gets a generic message so
            # library internals (key fetch errors, audience/client IDs) never leak.
            logger.exception("Google token verification failed")
            return Response(
                {"detail": "Invalid or expired Google authentication token."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if idinfo.get("iss") not in ("accounts.google.com", "https://accounts.google.com"):
            return Response({"detail": "Invalid Google token issuer."}, status=status.HTTP_400_BAD_REQUEST)

        email = idinfo.get("email")
        if not email or not idinfo.get("email_verified"):
            return Response(
                {"detail": "Google account has no verified email address."},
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
