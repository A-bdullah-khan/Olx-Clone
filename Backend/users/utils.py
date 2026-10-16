import re
import secrets

from django.conf import settings

EMAIL_REGEX = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]+$")
PHONE_REGEX = re.compile(r"^\+?\d{10,15}$")

OTP_LENGTH = 4
# Wrong guesses allowed against a single code before it is burned. A 4-digit code
# has only 10,000 possibilities, so without this cap it can be brute-forced well
# inside its expiry window.
OTP_MAX_FAILED_ATTEMPTS = 5
# Matches RESEND_COOLDOWN_SECONDS in the frontend's AuthModal.
OTP_RESEND_COOLDOWN_SECONDS = 30


def is_email(value: str) -> bool:
    """Return True if `value` looks like an email address."""
    return bool(EMAIL_REGEX.match(value))


def is_phone(value: str) -> bool:
    """Return True if `value` looks like a phone number (10-15 digits, optional leading +)."""
    return bool(PHONE_REGEX.match(value))


def get_identifier_field(value: str) -> str:
    """Map a raw email-or-phone string to the CustomUser field it identifies."""
    return "email" if is_email(value) else "phone_number"


def generate_otp_code() -> str:
    """Return a zero-padded numeric OTP drawn from a cryptographically secure source."""
    return f"{secrets.randbelow(10**OTP_LENGTH):0{OTP_LENGTH}d}"


def otp_codes_match(submitted: str, expected: str) -> bool:
    """Compare two OTP codes in constant time so response timing can't leak digits."""
    return secrets.compare_digest(submitted.encode(), expected.encode())


def log_otp_for_development(identifier: str, code: str) -> None:
    """Print an OTP code to the terminal - only when DEBUG is on, never in production."""
    if settings.DEBUG:
        print(f"=== OTP CODE FOR {identifier}: {code} ===")
