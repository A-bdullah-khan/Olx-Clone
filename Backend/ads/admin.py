from django.contrib import admin

from .models import Ad, Favorite


@admin.register(Ad)
class AdAdmin(admin.ModelAdmin):
    list_display = ("title", "owner", "price", "status", "category", "location", "created_at")
    list_filter = ("status", "category", "location")
    search_fields = ("title", "owner__email", "owner__phone_number")


@admin.register(Favorite)
class FavoriteAdmin(admin.ModelAdmin):
    list_display = ("user", "ad", "created_at")
    search_fields = ("user__email", "ad__title")
