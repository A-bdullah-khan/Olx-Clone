from django.urls import path

from .views import AddressListCreateView, OrderListView, PaymentMethodListView

urlpatterns = [
    path("orders/", OrderListView.as_view(), name="order-list"),
    path("addresses/", AddressListCreateView.as_view(), name="address-list-create"),
    path("payment-methods/", PaymentMethodListView.as_view(), name="payment-method-list"),
]
