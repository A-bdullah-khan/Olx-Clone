from django.db import models


class Country(models.Model):
    name = models.CharField(max_length=100)
    code = models.CharField(max_length=5, unique=True)

    class Meta:
        ordering = ["name"]

    def __str__(self):
        return self.name


class State(models.Model):
    name = models.CharField(max_length=100)
    country = models.ForeignKey(Country, on_delete=models.CASCADE, related_name="states")

    class Meta:
        ordering = ["name"]
        constraints = [
            models.UniqueConstraint(fields=["country", "name"], name="unique_state_name_per_country")
        ]

    def __str__(self):
        return self.name


class City(models.Model):
    name = models.CharField(max_length=100)
    state = models.ForeignKey(State, on_delete=models.CASCADE, related_name="cities")

    class Meta:
        ordering = ["name"]
        verbose_name_plural = "cities"
        constraints = [
            models.UniqueConstraint(fields=["state", "name"], name="unique_city_name_per_state")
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
            models.UniqueConstraint(fields=["parent", "slug"], name="unique_category_slug_per_parent")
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
