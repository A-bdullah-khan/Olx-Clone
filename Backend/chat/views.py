from django.db.models import Q
from django.shortcuts import get_object_or_404
from rest_framework import generics, status
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from ads.models import Ad
from .models import Conversation, Message
from .serializers import ConversationSerializer, MessageSerializer


class StartConversationView(APIView):
    """POST /api/chat/start/ - get or create the conversation between the authenticated
    buyer and the ad's seller.
    """

    permission_classes = [IsAuthenticated]

    def post(self, request):
        ad_id = request.data.get("ad_id")
        if not ad_id:
            raise ValidationError({"ad_id": "This field is required."})

        ad = get_object_or_404(Ad, pk=ad_id)
        if ad.user_id == request.user.id:
            raise ValidationError({"ad_id": "You can't start a chat on your own ad."})

        conversation, _ = Conversation.objects.get_or_create(
            ad=ad,
            buyer=request.user,
            defaults={"seller": ad.user},
        )
        serializer = ConversationSerializer(conversation, context={"request": request})
        return Response(serializer.data, status=status.HTTP_200_OK)


class ConversationListView(generics.ListAPIView):
    """GET /api/chat/conversations/ - conversations the authenticated user is part of, most recent first."""

    serializer_class = ConversationSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        return (
            Conversation.objects.filter(Q(buyer=user) | Q(seller=user))
            .select_related("ad", "buyer", "seller")
            .prefetch_related("ad__images", "messages")
        )


class MessageListView(generics.ListAPIView):
    """GET /api/chat/messages/<conversation_id>/ - message history; marks the other
    side's messages as read.
    """

    serializer_class = MessageSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        conversation = get_object_or_404(Conversation, pk=self.kwargs["conversation_id"])
        user = self.request.user
        if user.id not in (conversation.buyer_id, conversation.seller_id):
            raise PermissionDenied("You are not part of this conversation.")

        conversation.messages.filter(is_read=False).exclude(sender=user).update(is_read=True)
        return conversation.messages.select_related("sender").order_by("created_at")


class SendMessageView(generics.CreateAPIView):
    """POST /api/chat/messages/send/ - send a message inside a conversation the user is part of."""

    serializer_class = MessageSerializer
    permission_classes = [IsAuthenticated]

    def create(self, request, *args, **kwargs):
        conversation_id = request.data.get("conversation_id")
        text = (request.data.get("text") or "").strip()
        if not conversation_id or not text:
            raise ValidationError({"text": "conversation_id and text are required."})

        conversation = get_object_or_404(Conversation, pk=conversation_id)
        user = request.user
        if user.id not in (conversation.buyer_id, conversation.seller_id):
            raise PermissionDenied("You are not part of this conversation.")

        message = Message.objects.create(conversation=conversation, sender=user, text=text)
        conversation.save()  # bumps auto_now updated_at so the conversation resorts to the top

        serializer = self.get_serializer(message)
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class UnreadCountView(APIView):
    """GET /api/chat/unread-count/ - total unread message count across all of the user's conversations."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        count = (
            Message.objects.filter(Q(conversation__buyer=request.user) | Q(conversation__seller=request.user))
            .exclude(sender=request.user)
            .filter(is_read=False)
            .count()
        )
        return Response({"unread_count": count})
