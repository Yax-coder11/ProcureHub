import os
import json
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')
import django
django.setup()

from rest_framework.test import APIClient
from django.contrib.auth import get_user_model
from apps.dashboard.models import RFQ, Quotation, PurchaseOrder, Invoice, Payment, Vendor

User = get_user_model()

# Users
v_user = User.objects.filter(role='vendor').first()
vendor = Vendor.objects.filter(user=v_user).first()
p_user = User.objects.filter(role='procurement_officer').first()

approved_po = PurchaseOrder.objects.filter(vendor=vendor).first()
if not approved_po:
    approved_po = PurchaseOrder.objects.create(
        vendor=vendor,
        created_by=p_user,
        total_amount=100000.00,
        status='accepted',
        delivery_status='delivered'
    )
else:
    approved_po.status = 'accepted'
    approved_po.delivery_status = 'delivered'
    approved_po.save()

# Create an Invoice for testing
invoice = Invoice.objects.create(
    purchase_order=approved_po,
    vendor=vendor,
    amount=100000.00,
    status='pending',
    notes='Test payment invoice'
)

print(f"Test Invoice created: {invoice.invoice_number} (Amount: INR {invoice.amount}, Status: {invoice.status})")

client = APIClient()
client.force_authenticate(user=p_user)

# 1. Attempt payment on pending (unverified) invoice -> should fail
res_unverified = client.post('/api/dashboard/payments/', data={
    'invoice': invoice.id,
    'amount': 40000.00,
    'payment_date': '2026-08-02',
    'payment_method': 'bank_transfer',
    'transaction_id': 'UTR111111'
}, format='json')

print("1. Payment on unverified invoice status:", res_unverified.status_code)
assert res_unverified.status_code == 400, "Expected 400 validation error for unverified invoice"

# Verify invoice
invoice.status = 'verified'
invoice.save()
print(f"Invoice status updated to: {invoice.status}")

from django.utils import timezone
today_str = str(timezone.localdate())

# 2. Record Partial Payment (INR 40,000 out of INR 100,000)
res_partial = client.post('/api/dashboard/payments/', data={
    'invoice': invoice.id,
    'amount': 40000.00,
    'payment_date': today_str,
    'payment_method': 'bank_transfer',
    'transaction_id': 'UTR222222',
    'remarks': 'First installment'
}, format='json')

print("2. Partial payment status:", res_partial.status_code)
assert res_partial.status_code == 201
pay1_id = res_partial.data['id']

# Refresh invoice from DB
invoice.refresh_from_db()
print(f"Invoice status after INR 40,000 payment: {invoice.status}")
assert invoice.status == 'partially_paid', f"Expected partially_paid, got {invoice.status}"

# 3. Overpayment Attempt (Remaining due: INR 60,000; Attempting INR 70,000) -> should fail
res_over = client.post('/api/dashboard/payments/', data={
    'invoice': invoice.id,
    'amount': 70000.00,
    'payment_date': today_str,
    'payment_method': 'upi',
    'transaction_id': 'UPI333333'
}, format='json')

print("3. Overpayment status:", res_over.status_code)
assert res_over.status_code == 400, "Expected 400 validation error for overpayment"
print("Overpayment successfully prevented!")

# 4. Final Payment (Remaining balance INR 60,000) -> should succeed and set invoice status to 'paid'
res_final = client.post('/api/dashboard/payments/', data={
    'invoice': invoice.id,
    'amount': 60000.00,
    'payment_date': today_str,
    'payment_method': 'bank_transfer',
    'transaction_id': 'UTR444444',
    'remarks': 'Final clearance'
}, format='json')

print("4. Final payment status:", res_final.status_code)
assert res_final.status_code == 201

# Refresh invoice from DB
invoice.refresh_from_db()
print(f"Invoice status after final payment: {invoice.status}")
assert invoice.status == 'paid', f"Expected paid, got {invoice.status}"

# 5. Check Payment Stats
res_stats = client.get('/api/dashboard/payments/stats/')
print("5. Payment stats status:", res_stats.status_code)
assert res_stats.status_code == 200

print("\nALL PAYMENT BACKEND FLOW TESTS PASSED 100% SUCCESSFULLY!")
