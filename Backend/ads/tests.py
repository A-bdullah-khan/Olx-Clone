from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from catalog.models import Category

from .models import Ad


class AdCreateValidationTests(APITestCase):
    @classmethod
    def setUpTestData(cls):
        cls.user = get_user_model().objects.create_user(email="seller@example.com", password="pass-12345")
        cls.mobiles = Category.objects.create(name="Mobiles", slug="mobiles")
        cls.phones = Category.objects.create(name="Mobile Phones", slug="mobile-phones", parent=cls.mobiles)
        cls.vehicles = Category.objects.create(name="Vehicles", slug="vehicles")
        cls.cars = Category.objects.create(name="Cars", slug="cars", parent=cls.vehicles)

    def setUp(self):
        self.client.force_authenticate(self.user)

    def post_ad(self, **overrides):
        data = {
            "category": self.mobiles.id,
            "subcategory": self.phones.id,
            "title": "Test ad",
            "price": "100",
            **overrides,
        }
        data = {key: value for key, value in data.items() if value is not None}
        return self.client.post(reverse("ad-create"), data, format="multipart")

    def assert_rejected(self, response, field):
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn(field, response.data)
        self.assertEqual(Ad.objects.count(), 0)

    def test_negative_price_is_rejected(self):
        self.assert_rejected(self.post_ad(price="-5"), "price")

    def test_fractional_negative_price_is_rejected(self):
        self.assert_rejected(self.post_ad(price="-0.01"), "price")

    def test_zero_price_is_allowed(self):
        response = self.post_ad(price="0")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)

    def test_positive_price_is_allowed(self):
        response = self.post_ad(price="1500.50")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(str(Ad.objects.get().price), "1500.50")

    def test_subcategory_from_another_category_is_rejected(self):
        self.assert_rejected(self.post_ad(subcategory=self.cars.id), "subcategory")

    def test_top_level_category_as_subcategory_is_rejected(self):
        self.assert_rejected(self.post_ad(subcategory=self.vehicles.id), "subcategory")

    def test_subcategory_without_category_is_rejected(self):
        self.assert_rejected(self.post_ad(category=None), "subcategory")

    def test_matching_subcategory_is_allowed(self):
        response = self.post_ad()
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        ad = Ad.objects.get()
        self.assertEqual(ad.category, self.mobiles)
        self.assertEqual(ad.subcategory, self.phones)

    def test_category_without_subcategory_is_still_allowed(self):
        response = self.post_ad(subcategory=None)
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
