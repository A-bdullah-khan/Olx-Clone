from django.urls import path

from .views import AddressListCreateView, OrderListView

urlpatterns = [
    path("orders/", OrderListView.as_view(), name="order-list"),
    path("addresses/", AddressListCreateView.as_view(), name="address-list-create"),
]
