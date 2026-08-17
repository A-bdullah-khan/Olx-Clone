from rest_framework import generics
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Address, PaymentMethod
from .serializers import AddressSerializer, PaymentMethodSerializer


class OrderListView(APIView):
    """GET /api/orders/ - no order placement flow exists yet, so this always returns an empty list."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response([])


class AddressListCreateView(generics.ListCreateAPIView):
    """GET/POST /api/addresses/ - manage the authenticated user's saved addresses."""

    serializer_class = AddressSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Address.objects.filter(owner=self.request.user)

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)


class PaymentMethodListView(generics.ListAPIView):
    """GET /api/payment-methods/ - the authenticated user's saved payment cards."""

    serializer_class = PaymentMethodSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return PaymentMethod.objects.filter(owner=self.request.user)
