from django.conf import settings
from django.db import models, transaction


class Address(models.Model):
    owner = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="addresses")
    full_name = models.CharField(max_length=150)
    phone_number = models.CharField(max_length=20)
    address_line1 = models.CharField(max_length=255)
    address_line2 = models.CharField(max_length=255, blank=True)
    city = models.CharField(max_length=100)
    postal_code = models.CharField(max_length=20, blank=True)
    country = models.CharField(max_length=100, default="Pakistan")
    is_default = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        verbose_name_plural = "addresses"

    def save(self, *args, **kwargs):
        # A user may have only one default address: promoting this one demotes the rest
        # in the same transaction so readers never observe two defaults.
        with transaction.atomic():
            super().save(*args, **kwargs)
            if self.is_default:
                Address.objects.filter(owner=self.owner, is_default=True).exclude(pk=self.pk).update(
                    is_default=False
                )

    def __str__(self):
        return f"{self.full_name} - {self.city}"
