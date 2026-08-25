from django.contrib import admin

from .models import Address


@admin.register(Address)
class AddressAdmin(admin.ModelAdmin):
    list_display = ("full_name", "owner", "city", "country", "is_default", "created_at")
    list_select_related = ("owner",)
    list_filter = ("country", "is_default")
    search_fields = ("full_name", "owner__email", "city")
