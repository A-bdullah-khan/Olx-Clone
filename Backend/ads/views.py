from django import forms
from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import transaction
from django.db.models import Prefetch, Q
from django.shortcuts import get_object_or_404
from rest_framework import generics, status
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.pagination import PageNumberPagination
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Ad, AdImage, Favorite
from .serializers import AdCreateSerializer, AdSerializer, AdStatusUpdateSerializer


def _favorites_prefetch(user):
    """Prefetch only this user's own Favorite row per ad, so AdSerializer.get_is_favorite
    can read `ad.prefetched_favorites` instead of issuing one EXISTS query per ad."""
    favorites = Favorite.objects.filter(user=user) if user.is_authenticated else Favorite.objects.none()
    return Prefetch("favorited_by", queryset=favorites, to_attr="prefetched_favorites")


class AdSearchPagination(PageNumberPagination):
    page_size = 12
    page_size_query_param = "page_size"
    max_page_size = 48


class AdSearchView(generics.ListAPIView):
    """GET /api/ads/ - public search/browse across active ads.

    Query params: q, category (slug or id), subcategory (slug or id), city / location
    (id or free-text name), min_price, max_price, ordering.
    """

    serializer_class = AdSerializer
    pagination_class = AdSearchPagination

    ORDERING_OPTIONS = {
        "-created_at": "-created_at",
        "created_at": "created_at",
        "price": "price",
        "-price": "-price",
    }
    DEFAULT_ORDERING = "-created_at"

    def get_queryset(self):
        queryset = (
            Ad.objects.filter(status=Ad.STATUS_ACTIVE)
            .select_related("category", "subcategory", "location", "user")
            .prefetch_related("images", _favorites_prefetch(self.request.user))
        )
        params = self.request.query_params

        q = params.get("q", "").strip()
        if q:
            queryset = queryset.filter(Q(title__icontains=q) | Q(description__icontains=q))

        category = params.get("category", "").strip()
        if category:
            # Category selection targets a top-level category from the sidebar, but ads are
            # tagged with a leaf subcategory - match the category itself or any of its children.
            if category.isdigit():
                category_id = int(category)
                queryset = queryset.filter(Q(category_id=category_id) | Q(category__parent_id=category_id))
            else:
                queryset = queryset.filter(Q(category__slug=category) | Q(category__parent__slug=category))

        subcategory = params.get("subcategory", "").strip()
        if subcategory:
            if subcategory.isdigit():
                queryset = queryset.filter(subcategory_id=int(subcategory))
            else:
                queryset = queryset.filter(subcategory__slug=subcategory)

        # "city" is the preferred param name; "location" is kept as an alias for
        # backwards compatibility with the navbar's free-text city search. City has no
        # slug column, so a slugified value (e.g. "abbottabad") is matched back against
        # the name by undoing the hyphenation before the icontains lookup.
        city = (params.get("city") or params.get("location") or "").strip()
        if city:
            if city.isdigit():
                queryset = queryset.filter(location_id=int(city))
            else:
                queryset = queryset.filter(location__name__icontains=city.replace("-", " "))

        min_price = self._parse_decimal(params.get("min_price"))
        if min_price is not None:
            queryset = queryset.filter(price__gte=min_price)

        max_price = self._parse_decimal(params.get("max_price"))
        if max_price is not None:
            queryset = queryset.filter(price__lte=max_price)

        ordering = self.ORDERING_OPTIONS.get(params.get("ordering"), self.DEFAULT_ORDERING)
        return queryset.order_by(ordering)

    @staticmethod
    def _parse_decimal(value):
        if not value:
            return None
        try:
            return float(value)
        except ValueError:
            return None


class AdCreateView(generics.CreateAPIView):
    """POST /api/ads/create/ - post a new ad with attributes and photos (multipart/form-data)."""

    serializer_class = AdCreateSerializer
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        images = request.FILES.getlist("images")

        # Reject unreadable photos (e.g. HEIC) up front with a field error the form can show.
        for image in images:
            try:
                forms.ImageField().clean(image)
            except DjangoValidationError as error:
                raise ValidationError({"images": error.messages})

        # All or nothing, so a failed upload can't leave a photo-less ad behind.
        with transaction.atomic():
            ad = serializer.save(user=request.user)
            for index, image in enumerate(images):
                AdImage.objects.create(ad=ad, image=image, is_cover=(index == 0))

        output = AdSerializer(ad, context=self.get_serializer_context())
        return Response(output.data, status=status.HTTP_201_CREATED)


class MyAdsView(generics.ListAPIView):
    """GET /api/ads/my-ads/ - ads posted by the authenticated user."""

    serializer_class = AdSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return (
            Ad.objects.filter(user=self.request.user)
            .select_related("category", "subcategory", "location", "user")
            .prefetch_related("images", _favorites_prefetch(self.request.user))
        )


class FavoritesView(generics.ListAPIView):
    """GET /api/ads/favorites/ - ads the authenticated user has favorited."""

    serializer_class = AdSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return (
            Ad.objects.filter(favorited_by__user=self.request.user)
            .select_related("category", "subcategory", "location", "user")
            .prefetch_related("images", _favorites_prefetch(self.request.user))
            .order_by("-favorited_by__created_at")
        )


class AdDetailView(generics.RetrieveDestroyAPIView):
    """GET /api/ads/<id>/ - a single ad's full detail, public. DELETE - the ad's owner can remove it."""

    serializer_class = AdSerializer
    queryset = Ad.objects.select_related("category", "subcategory", "location", "user").prefetch_related(
        "images"
    )

    def get_permissions(self):
        if self.request.method == "DELETE":
            return [IsAuthenticated()]
        return [AllowAny()]

    def perform_destroy(self, instance):
        if instance.user_id != self.request.user.id:
            raise PermissionDenied("You can only delete your own ads.")
        instance.delete()


class AdStatusUpdateView(generics.UpdateAPIView):
    """PATCH /api/ads/<id>/status/ - the ad's owner marks it Active or Sold."""

    serializer_class = AdStatusUpdateSerializer
    permission_classes = [IsAuthenticated]
    queryset = Ad.objects.all()
    http_method_names = ["patch"]

    def get_object(self):
        instance = super().get_object()
        if instance.user_id != self.request.user.id:
            raise PermissionDenied("You can only update your own ads.")
        return instance

    def update(self, request, *args, **kwargs):
        super().update(request, *args, **kwargs)
        instance = self.get_object()
        return Response(AdSerializer(instance, context=self.get_serializer_context()).data)


class FavoriteToggleView(APIView):
    """POST /api/ads/<id>/favorite/ - save an ad to favorites. DELETE - remove it."""

    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        ad = get_object_or_404(Ad, pk=pk)
        Favorite.objects.get_or_create(user=request.user, ad=ad)
        return Response({"is_favorite": True})

    def delete(self, request, pk):
        Favorite.objects.filter(user=request.user, ad_id=pk).delete()
        return Response({"is_favorite": False})
