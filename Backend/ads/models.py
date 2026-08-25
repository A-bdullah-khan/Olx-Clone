import os
from io import BytesIO

from django.conf import settings
from django.core.files.base import ContentFile
from django.db import models
from PIL import Image, ImageOps


class Ad(models.Model):
    STATUS_ACTIVE = "active"
    STATUS_SOLD = "sold"
    STATUS_EXPIRED = "expired"
    STATUS_CHOICES = [
        (STATUS_ACTIVE, "Active"),
        (STATUS_SOLD, "Sold"),
        (STATUS_EXPIRED, "Expired"),
    ]

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="ads")
    category = models.ForeignKey(
        "catalog.Category", on_delete=models.SET_NULL, null=True, blank=True, related_name="ads"
    )
    subcategory = models.ForeignKey(
        "catalog.Category", on_delete=models.SET_NULL, null=True, blank=True, related_name="subcategory_ads"
    )
    brand = models.CharField(max_length=100, blank=True, default="")
    condition = models.CharField(max_length=10, choices=[("used", "Used"), ("new", "New")], default="used")
    title = models.CharField(max_length=70)
    description = models.TextField(max_length=4096, blank=True, default="")
    price = models.DecimalField(max_digits=12, decimal_places=2)
    location = models.ForeignKey(
        "catalog.City", on_delete=models.SET_NULL, null=True, blank=True, related_name="ads"
    )
    phone_number = models.CharField(max_length=20, blank=True, default="")
    show_phone = models.BooleanField(default=True)
    status = models.CharField(max_length=10, choices=STATUS_CHOICES, default=STATUS_ACTIVE)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return self.title


class AdImage(models.Model):
    MAX_DIMENSION = 1200
    JPEG_QUALITY = 80

    ad = models.ForeignKey(Ad, on_delete=models.CASCADE, related_name="images")
    image = models.ImageField(upload_to="ads/")
    is_cover = models.BooleanField(default=False)

    class Meta:
        ordering = ["-is_cover", "id"]

    def __str__(self):
        return f"Image for {self.ad}"

    def save(self, *args, **kwargs):
        # Only compress on the initial upload - re-saving an already-processed
        # image (e.g. toggling is_cover) would otherwise re-encode it every time,
        # degrading quality a little more with each save.
        if self._state.adding and self.image:
            self.image = self._compress(self.image)
        super().save(*args, **kwargs)

    def _compress(self, uploaded_file):
        """Downscale to at most 1200px on the longest side and re-encode as JPEG q80.

        exif_transpose bakes in the phone-camera rotation flag before it gets
        stripped by re-encoding, so photos don't end up sideways.
        """
        image = Image.open(uploaded_file)
        image = ImageOps.exif_transpose(image)
        image = image.convert("RGB")
        image.thumbnail((self.MAX_DIMENSION, self.MAX_DIMENSION), Image.LANCZOS)

        buffer = BytesIO()
        image.save(buffer, format="JPEG", quality=self.JPEG_QUALITY, optimize=True)
        buffer.seek(0)

        name = os.path.splitext(uploaded_file.name)[0] + ".jpg"
        return ContentFile(buffer.read(), name=name)


class Favorite(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="favorites")
    ad = models.ForeignKey(Ad, on_delete=models.CASCADE, related_name="favorited_by")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        unique_together = ("user", "ad")

    def __str__(self):
        return f"{self.user} → {self.ad}"
