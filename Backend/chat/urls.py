from django.urls import path

from .views import (
    ConversationListView,
    MessageListView,
    SendMessageView,
    StartConversationView,
    UnreadCountView,
)

urlpatterns = [
    path("start/", StartConversationView.as_view(), name="chat-start"),
    path("conversations/", ConversationListView.as_view(), name="chat-conversation-list"),
    path("messages/send/", SendMessageView.as_view(), name="chat-message-send"),
    path("messages/<int:conversation_id>/", MessageListView.as_view(), name="chat-message-list"),
    path("unread-count/", UnreadCountView.as_view(), name="chat-unread-count"),
]
