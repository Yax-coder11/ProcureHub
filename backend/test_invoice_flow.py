import os
import json
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')
import django
django.setup()

from rest_framework.test import APIClient
from django.contrib.auth import get_user_model
from apps.dashboard.models import RFQ, Quotation, PurchaseOrder, Invoice, Vendor

User = get_user_model()

# Fetch vendor user
v_user = User.objects.filter(role='vendor').first()
if not v_user:
    v_user = User.objects.create_user(username='testvendor', password='Password123!', role='vendor')
vendor, _ = Vendor.objects.get_or_create(user=v_user, defaults={'company_name': 'Acme Vendor Corp', 'contact_email': 'vendor@example.com'})

# Fetch officer user
p_user = User.objects.filter(role='procurement_officer').first()
if not p_user:
    p_user = User.objects.create_user(username='testofficer', password='Password123!', role='procurement_officer')

approved_po = PurchaseOrder.objects.filter(vendor=vendor).first()
if not approved_po:
    approved_po = PurchaseOrder.objects.create(
        vendor=vendor,
        created_by=p_user,
        total_amount=15000.00,
        status='accepted',
        delivery_status='delivered'
    )
else:
    approved_po.status = 'accepted'
    approved_po.delivery_status = 'delivered'
    approved_po.save()

print(f"Approved PO: {approved_po.po_number} (ID: {approved_po.id}, Vendor: {approved_po.vendor.id})")

# Clear existing invoices for this PO for clean test
Invoice.objects.filter(purchase_order=approved_po).delete()

client = APIClient()
client.force_authenticate(user=v_user)

# 1. Create Invoice for Approved PO
res1 = client.post('/api/dashboard/invoices/', data={
    'purchase_order': approved_po.id,
    'amount': 15000.00,
    'due_date': '2026-09-01',
    'notes': 'Test invoice for approved PO'
}, format='json')

print("1. Create status:", res1.status_code)
assert res1.status_code == 201
inv_id = res1.data['id']
print(f"Created Invoice ID: {inv_id}, Invoice#: {res1.data['invoice_number']}, Status: {res1.data['status']}")

# 2. Attempt Duplicate Invoice Creation for same PO
res_dup = client.post('/api/dashboard/invoices/', data={
    'purchase_order': approved_po.id,
    'amount': 15000.00,
    'due_date': '2026-09-01',
    'notes': 'Duplicate test'
}, format='json')

print("2. Duplicate Invoice status:", res_dup.status_code)
print("Duplicate error:", res_dup.data)
assert res_dup.status_code == 400

# 3. Authenticate as Procurement Officer to Verify Invoice
client.force_authenticate(user=p_user)
res_verify = client.post(f'/api/dashboard/invoices/{inv_id}/verify/')
print("3. Verify Invoice status:", res_verify.status_code)
print("Verify data:", res_verify.data)
assert res_verify.status_code == 200
assert res_verify.data['invoice']['status'] == 'verified'

# 4. Mark Invoice as Paid
res_pay = client.post(f'/api/dashboard/invoices/{inv_id}/pay/')
print("4. Pay Invoice status:", res_pay.status_code)
print("Pay data:", res_pay.data)
assert res_pay.status_code == 200
assert res_pay.data['invoice']['status'] == 'paid'

# 5. Check Invoice Stats
res_stats = client.get('/api/dashboard/invoices/stats/')
print("5. Invoice Stats status:", res_stats.status_code)
print("Stats data:", res_stats.data)
assert res_stats.status_code == 200

print("\nALL INVOICE BACKEND FLOW TESTS PASSED 100% SUCCESSFULLY!")
