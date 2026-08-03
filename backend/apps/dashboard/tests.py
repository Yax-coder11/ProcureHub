from decimal import Decimal

from django.contrib.auth import get_user_model
from django.db import IntegrityError
from django.test import TestCase
from rest_framework.test import APIRequestFactory, force_authenticate

from .models import Quotation, RFQ, Vendor
from .views import SelectWinningQuotationView


class QuotationWorkflowTests(TestCase):
    def setUp(self):
        self.factory = APIRequestFactory()
        self.User = get_user_model()

        self.procurement_user = self.User.objects.create_user(
            username="procurement",
            email="procurement@example.com",
            password="secret123",
            role="procurement_officer",
        )
        self.procurement_user.role = "procurement_officer"
        self.procurement_user.save(update_fields=["role"])

        self.vendor_a_user = self.User.objects.create_user(
            username="vendor_a",
            email="vendor_a@example.com",
            password="secret123",
            role="vendor",
        )
        self.vendor_b_user = self.User.objects.create_user(
            username="vendor_b",
            email="vendor_b@example.com",
            password="secret123",
            role="vendor",
        )

        self.vendor_a = Vendor.objects.create(
            user=self.vendor_a_user,
            company_name="Vendor A",
            contact_email="vendor_a@example.com",
        )
        self.vendor_b = Vendor.objects.create(
            user=self.vendor_b_user,
            company_name="Vendor B",
            contact_email="vendor_b@example.com",
        )

        self.rfq = RFQ.objects.create(
            title="Network upgrade",
            description="Replace the network core",
            created_by=self.procurement_user,
            status="assigned",
        )
        self.rfq.assigned_vendors.set([self.vendor_a, self.vendor_b])

    def test_different_vendors_can_submit_distinct_quotations_for_same_rfq(self):
        Quotation.objects.create(
            rfq=self.rfq,
            vendor=self.vendor_a,
            unit_price=Decimal("100"),
            quantity=2,
            total_price=Decimal("200"),
            status="submitted",
        )
        Quotation.objects.create(
            rfq=self.rfq,
            vendor=self.vendor_b,
            unit_price=Decimal("120"),
            quantity=2,
            total_price=Decimal("240"),
            status="submitted",
        )

        quotations = Quotation.objects.filter(rfq=self.rfq)
        self.assertEqual(quotations.count(), 2)
        self.assertTrue(quotations.filter(vendor=self.vendor_a).exists())
        self.assertTrue(quotations.filter(vendor=self.vendor_b).exists())

    def test_duplicate_quotation_for_same_vendor_is_blocked(self):
        Quotation.objects.create(
            rfq=self.rfq,
            vendor=self.vendor_a,
            unit_price=Decimal("100"),
            quantity=1,
            total_price=Decimal("100"),
            status="submitted",
        )

        with self.assertRaises(IntegrityError):
            Quotation.objects.create(
                rfq=self.rfq,
                vendor=self.vendor_a,
                unit_price=Decimal("130"),
                quantity=1,
                total_price=Decimal("130"),
                status="submitted",
            )

    def test_select_winner_marks_only_the_selected_quotation_as_selected(self):
        first = Quotation.objects.create(
            rfq=self.rfq,
            vendor=self.vendor_a,
            unit_price=Decimal("100"),
            quantity=1,
            total_price=Decimal("100"),
            status="submitted",
        )
        second = Quotation.objects.create(
            rfq=self.rfq,
            vendor=self.vendor_b,
            unit_price=Decimal("110"),
            quantity=1,
            total_price=Decimal("110"),
            status="submitted",
        )

        request = self.factory.post(f"/dashboard/quotations/{first.id}/select-winner/", {})
        force_authenticate(request, self.procurement_user)

        response = SelectWinningQuotationView.as_view()(request, pk=first.id)

        self.assertEqual(response.status_code, 200)
        first.refresh_from_db()
        second.refresh_from_db()
        self.assertEqual(first.status, "selected")
        self.assertEqual(second.status, "rejected")
        self.rfq.refresh_from_db()
        self.assertEqual(self.rfq.status, "approved")

    def test_second_winner_selection_is_blocked_after_finalization(self):
        first = Quotation.objects.create(
            rfq=self.rfq,
            vendor=self.vendor_a,
            unit_price=Decimal("100"),
            quantity=1,
            total_price=Decimal("100"),
            status="submitted",
        )
        second = Quotation.objects.create(
            rfq=self.rfq,
            vendor=self.vendor_b,
            unit_price=Decimal("110"),
            quantity=1,
            total_price=Decimal("110"),
            status="submitted",
        )

        request = self.factory.post(f"/dashboard/quotations/{first.id}/select-winner/", {})
        force_authenticate(request, self.procurement_user)
        SelectWinningQuotationView.as_view()(request, pk=first.id)

        second_request = self.factory.post(f"/dashboard/quotations/{second.id}/select-winner/", {})
        force_authenticate(second_request, self.procurement_user)
        second_response = SelectWinningQuotationView.as_view()(second_request, pk=second.id)

        self.assertEqual(second_response.status_code, 400)
        first.refresh_from_db()
        second.refresh_from_db()
        self.assertEqual(first.status, "selected")
        self.assertEqual(second.status, "rejected")
