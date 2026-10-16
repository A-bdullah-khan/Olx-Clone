from datetime import timedelta
from io import StringIO
from unittest import mock

from django.test import TestCase, override_settings
from django.utils import timezone
from rest_framework.test import APIClient

from users.models import CustomUser, OTPVerification
from users.utils import OTP_MAX_FAILED_ATTEMPTS, generate_otp_code, log_otp_for_development

EMAIL = "otp@test.com"


class OTPTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        r = self.client.post("/api/auth/register/", {"first_name": "A", "last_name": "B", "email": EMAIL, "password": "secret123"}, format="json")
        assert r.status_code == 201, r.data
        self.otp = OTPVerification.objects.get(user_identifier=EMAIL, is_used=False)

    def verify(self, code):
        return self.client.post("/api/auth/verify-otp/", {"email_or_phone": EMAIL, "otp_code": code}, format="json")

    def wrong(self):
        return "0000" if self.otp.otp_code != "0000" else "1111"

    def test_code_format(self):
        for _ in range(500):
            c = generate_otp_code()
            self.assertEqual(len(c), 4); self.assertTrue(c.isdigit())

    def test_success(self):
        r = self.verify(self.otp.otp_code)
        self.assertEqual(r.status_code, 200); self.assertIn("tokens", r.data)
        self.assertTrue(CustomUser.objects.get(email=EMAIL).is_verified)
        self.assertEqual(self.verify(self.otp.otp_code).status_code, 400)  # single use

    def test_attempt_limit_burns_code(self):
        for _ in range(OTP_MAX_FAILED_ATTEMPTS - 1):
            self.assertEqual(self.verify(self.wrong()).status_code, 400)
        self.assertEqual(self.verify(self.wrong()).status_code, 429)
        self.assertEqual(self.verify(self.otp.otp_code).status_code, 400)  # correct code now dead

    def test_expired(self):
        OTPVerification.objects.filter(pk=self.otp.pk).update(created_at=timezone.now() - timedelta(minutes=10, seconds=1))
        r = self.verify(self.otp.otp_code)
        self.assertEqual(r.status_code, 400); self.assertIn("expired", r.data["detail"])

    def test_resend_cooldown_and_invalidation(self):
        r = self.client.post("/api/auth/resend-otp/", {"email_or_phone": EMAIL}, format="json")
        self.assertEqual(r.status_code, 429)
        OTPVerification.objects.filter(pk=self.otp.pk).update(created_at=timezone.now() - timedelta(seconds=31))
        r = self.client.post("/api/auth/resend-otp/", {"email_or_phone": EMAIL}, format="json")
        self.assertEqual(r.status_code, 200)
        self.assertEqual(OTPVerification.objects.filter(user_identifier=EMAIL, is_used=False).count(), 1)
        new = OTPVerification.objects.get(user_identifier=EMAIL, is_used=False)
        if new.otp_code != self.otp.otp_code:
            self.assertEqual(self.verify(self.otp.otp_code).status_code, 400)
        self.assertEqual(self.verify(new.otp_code).status_code, 200)

    def test_debug_gated_print(self):
        for debug, expect in ((False, ""), (True, "1234")):
            with override_settings(DEBUG=debug), mock.patch("sys.stdout", new_callable=StringIO) as out:
                log_otp_for_development(EMAIL, "1234")
            self.assertEqual("1234" in out.getvalue(), bool(expect))
