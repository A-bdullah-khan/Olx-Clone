from django.contrib import admin

from .models import Address, PaymentMethod


@admin.register(Address)
class AddressAdmin(admin.ModelAdmin):
    list_display = ("full_name", "owner", "city", "country", "is_default", "created_at")
    list_filter = ("country", "is_default")
    search_fields = ("full_name", "owner__email", "city")


@admin.register(PaymentMethod)
class PaymentMethodAdmin(admin.ModelAdmin):
    list_display = ("owner", "brand", "last4", "expiry_month", "expiry_year", "created_at")
    search_fields = ("owner__email", "card_holder_name")
