import re

EMAIL_REGEX = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]+$")
PHONE_REGEX = re.compile(r"^\+?\d{10,15}$")


def is_email(value):
    return bool(EMAIL_REGEX.match(value))


def is_phone(value):
    return bool(PHONE_REGEX.match(value))


def get_identifier_field(value):
    """Map a raw email-or-phone string to the CustomUser field it identifies."""
    return "email" if is_email(value) else "phone_number"
