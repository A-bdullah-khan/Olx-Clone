from django.contrib import admin

from .models import Brand, Category, City, Country, State


@admin.register(Country)
class CountryAdmin(admin.ModelAdmin):
    list_display = ("name", "code")
    search_fields = ("name", "code")


@admin.register(State)
class StateAdmin(admin.ModelAdmin):
    list_display = ("name", "country")
    list_select_related = ("country",)
    list_filter = ("country",)
    search_fields = ("name",)


@admin.register(City)
class CityAdmin(admin.ModelAdmin):
    list_display = ("name", "state")
    list_select_related = ("state",)
    list_filter = ("state",)
    search_fields = ("name",)


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ("name", "slug", "icon_name", "order", "parent")
    list_select_related = ("parent",)
    list_filter = ("parent",)
    search_fields = ("name",)


@admin.register(Brand)
class BrandAdmin(admin.ModelAdmin):
    list_display = ("name", "subcategory", "order")
    list_select_related = ("subcategory",)
    list_filter = ("subcategory",)
    search_fields = ("name",)
