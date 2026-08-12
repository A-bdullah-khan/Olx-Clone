from django.contrib.auth.base_user import BaseUserManager


class CustomUserManager(BaseUserManager):
    """Manager for CustomUser, supporting signup by email or phone number."""

    use_in_migrations = True

    def _create_user(self, password, **extra_fields):
        email = extra_fields.get("email")
        phone_number = extra_fields.get("phone_number")
        if not email and not phone_number:
            raise ValueError("Users must have an email address or phone number")

        if email:
            extra_fields["email"] = self.normalize_email(email)

        user = self.model(**extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_user(self, password=None, **extra_fields):
        extra_fields.setdefault("is_staff", False)
        extra_fields.setdefault("is_superuser", False)
        return self._create_user(password, **extra_fields)

    def create_superuser(self, email, password=None, **extra_fields):
        extra_fields["email"] = email
        extra_fields.setdefault("is_staff", True)
        extra_fields.setdefault("is_superuser", True)
        extra_fields.setdefault("is_verified", True)

        if extra_fields.get("is_staff") is not True:
            raise ValueError("Superuser must have is_staff=True")
        if extra_fields.get("is_superuser") is not True:
            raise ValueError("Superuser must have is_superuser=True")

        return self._create_user(password, **extra_fields)
