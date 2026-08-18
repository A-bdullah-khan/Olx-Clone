from django.db import models


class Location(models.Model):
    """Self-referencing location tree, e.g. Pakistan -> Punjab -> Lahore."""

    name = models.CharField(max_length=100)
    slug = models.SlugField(max_length=120)
    parent = models.ForeignKey(
        "self",
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name="children",
    )

    class Meta:
        ordering = ["name"]
        constraints = [
            models.UniqueConstraint(
                fields=["parent", "slug"], name="unique_location_slug_per_parent"
            )
        ]

    def __str__(self):
        return self.name


class Category(models.Model):
    """Self-referencing category tree for the mega menu, e.g. Mobiles -> Mobile Phones."""

    name = models.CharField(max_length=100)
    slug = models.SlugField(max_length=120)
    icon_name = models.CharField(max_length=50, blank=True)
    order = models.PositiveIntegerField(default=0)
    parent = models.ForeignKey(
        "self",
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name="children",
    )

    class Meta:
        ordering = ["order", "name"]
        verbose_name_plural = "categories"
        constraints = [
            models.UniqueConstraint(
                fields=["parent", "slug"], name="unique_category_slug_per_parent"
            )
        ]

    def __str__(self):
        return self.name


class Brand(models.Model):
    """A brand offered under a leaf subcategory, e.g. Apple under Mobile Phones."""

    name = models.CharField(max_length=100)
    slug = models.SlugField(max_length=120)
    subcategory = models.ForeignKey(Category, on_delete=models.CASCADE, related_name="brands")
    order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["order", "name"]
        constraints = [
            models.UniqueConstraint(fields=["subcategory", "slug"], name="unique_brand_slug_per_subcategory")
        ]

    def __str__(self):
        return f"{self.name} ({self.subcategory.name})"
