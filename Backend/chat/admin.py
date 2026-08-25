from django.contrib import admin

from .models import Conversation, Message


@admin.register(Conversation)
class ConversationAdmin(admin.ModelAdmin):
    list_display = ("id", "ad", "buyer", "seller", "updated_at")
    list_select_related = ("ad", "buyer", "seller")
    search_fields = ("ad__title", "buyer__email", "seller__email")


@admin.register(Message)
class MessageAdmin(admin.ModelAdmin):
    list_display = ("id", "conversation", "sender", "is_read", "created_at")
    list_select_related = ("conversation", "sender")
    list_filter = ("is_read",)
    search_fields = ("text", "sender__email")
