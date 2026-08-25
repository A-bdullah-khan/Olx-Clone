from django.contrib import admin

from .models import Ad, AdImage, Favorite


class AdImageInline(admin.TabularInline):
    model = AdImage
    extra = 0


@admin.register(Ad)
class AdAdmin(admin.ModelAdmin):
    list_display = ("title", "user", "price", "condition", "status", "category", "subcategory", "created_at")
    list_select_related = ("user", "category", "subcategory")
    list_filter = ("status", "condition", "category", "subcategory", "location")
    search_fields = ("title", "user__email", "user__phone_number")
    inlines = [AdImageInline]


@admin.register(Favorite)
class FavoriteAdmin(admin.ModelAdmin):
    list_display = ("user", "ad", "created_at")
    list_select_related = ("user", "ad")
    search_fields = ("user__email", "ad__title")
