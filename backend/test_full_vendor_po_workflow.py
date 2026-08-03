import os
import json
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')
import django
django.setup()

from rest_framework.test import APIClient
from django.contrib.auth import get_user_model
from apps.dashboard.models import RFQ, Quotation, PurchaseOrder, Invoice, Payment, Vendor

User = get_user_model()

print("==================================================================")
print("STARTING COMPLETE VENDOR PURCHASE ORDER WORKFLOW VALIDATION")
print("==================================================================")

# 1. Setup Test Users & Vendors
v1_user, _ = User.objects.get_or_create(username='vendor_alpha', defaults={'email': 'alpha@vendor.com', 'role': 'vendor'})
v1_user.role = 'vendor'
v1_user.save()
vendor_alpha, _ = Vendor.objects.get_or_create(user=v1_user, defaults={'company_name': 'Alpha Supplies Ltd', 'contact_email': 'alpha@vendor.com'})

v2_user, _ = User.objects.get_or_create(username='vendor_beta', defaults={'email': 'beta@vendor.com', 'role': 'vendor'})
v2_user.role = 'vendor'
v2_user.save()
vendor_beta, _ = Vendor.objects.get_or_create(user=v2_user, defaults={'company_name': 'Beta Logistics Ltd', 'contact_email': 'beta@vendor.com'})

p_user, _ = User.objects.get_or_create(username='officer_proc', defaults={'email': 'officer@procure.com', 'role': 'procurement_officer'})
p_user.role = 'procurement_officer'
p_user.save()

m_user, _ = User.objects.get_or_create(username='manager_boss', defaults={'email': 'manager@procure.com', 'role': 'manager'})
m_user.role = 'manager'
m_user.save()

print("[OK] Setup test users: Alpha Vendor, Beta Vendor, Procurement Officer, Manager.")

# 2. Create RFQ & Quotation & Purchase Order (pending approval)
rfq = RFQ.objects.create(title="Office Laptops 2026", created_by=p_user, status="assigned")
rfq.assigned_vendors.set([vendor_alpha, vendor_beta])

quote = Quotation.objects.create(
    rfq=rfq,
    vendor=vendor_alpha,
    unit_price=50000.00,
    quantity=2,
    total_price=100000.00,
    status="selected"
)

po_alpha = PurchaseOrder.objects.create(
    rfq=rfq,
    vendor=vendor_alpha,
    created_by=p_user,
    total_amount=100000.00,
    status="pending_approval"
)

po_beta = PurchaseOrder.objects.create(
    rfq=rfq,
    vendor=vendor_beta,
    created_by=p_user,
    total_amount=50000.00,
    status="pending_approval"
)

client = APIClient()

# Requirement 1: Vendor can only view Purchase Orders assigned to them (and after approval).
client.force_authenticate(user=v1_user)
res_v1_list = client.get('/api/dashboard/purchase-orders/')
assert res_v1_list.status_code == 200
v1_pos = res_v1_list.data.get('results', res_v1_list.data)
v1_ids = [p['id'] for p in v1_pos]
assert po_alpha.id not in v1_ids, "Unapproved PO should not be visible to vendor"
assert po_beta.id not in v1_ids, "Beta's PO should never be visible to Alpha"
print("[OK] Requirement 1 Validated: Pending/Unapproved POs hidden from vendor list.")

# Manager Approves PO Alpha
client.force_authenticate(user=m_user)
res_app = client.post(f'/api/dashboard/purchase-orders/{po_alpha.id}/approve/')
assert res_app.status_code == 200
po_alpha.refresh_from_db()
assert po_alpha.status == "approved"
print("[OK] Manager Approved PO Alpha.")

# Now Alpha Vendor views PO list
client.force_authenticate(user=v1_user)
res_v1_list2 = client.get('/api/dashboard/purchase-orders/')
assert res_v1_list2.status_code == 200
v1_pos2 = res_v1_list2.data.get('results', res_v1_list2.data)
v1_ids2 = [p['id'] for p in v1_pos2]
assert po_alpha.id in v1_ids2, "Approved PO Alpha must be visible to Alpha Vendor"
assert po_beta.id not in v1_ids2, "Beta's PO must NOT be visible to Alpha Vendor"
print("[OK] Requirement 1 Validated: Alpha Vendor can ONLY view POs assigned to Alpha Vendor.")

# Requirement 2: Vendor can Accept or Reject PO.
# Test Vendor Accept
res_accept = client.post(f'/api/dashboard/purchase-orders/{po_alpha.id}/vendor-accept/')
assert res_accept.status_code == 200
po_alpha.refresh_from_db()
assert po_alpha.status == "accepted"
assert po_alpha.delivery_status == "pending"
print("[OK] Requirement 2 Validated: Vendor accepted PO Alpha (status: accepted, delivery: pending).")

# Requirement 4 (Gate Check 1): Invoice CANNOT be created while delivery_status is 'pending'
res_inv_gate1 = client.post('/api/dashboard/invoices/', data={
    'purchase_order': po_alpha.id,
    'amount': 100000.00,
    'notes': 'Premature invoice test'
}, format='json')
assert res_inv_gate1.status_code == 400, "Expected 400 because PO is not delivered yet"
print("[OK] Requirement 4 Gate 1 Validated: Invoice blocked when delivery_status is 'pending'.")

# Requirement 3: Vendor updates delivery status (Pending -> Shipped -> Delivered)
res_ship = client.post(f'/api/dashboard/purchase-orders/{po_alpha.id}/delivery-status/', data={'delivery_status': 'shipped'}, format='json')
assert res_ship.status_code == 200
po_alpha.refresh_from_db()
assert po_alpha.delivery_status == "shipped"
print("[OK] Requirement 3 Validated: Delivery status updated to 'shipped'.")

# Requirement 4 (Gate Check 2): Invoice CANNOT be created while delivery_status is 'shipped'
res_inv_gate2 = client.post('/api/dashboard/invoices/', data={
    'purchase_order': po_alpha.id,
    'amount': 100000.00,
    'notes': 'Shipped state invoice test'
}, format='json')
assert res_inv_gate2.status_code == 400, "Expected 400 because PO is shipped but not delivered"
print("[OK] Requirement 4 Gate 2 Validated: Invoice blocked when delivery_status is 'shipped'.")

# Update delivery status to 'delivered'
res_deliver = client.post(f'/api/dashboard/purchase-orders/{po_alpha.id}/delivery-status/', data={'delivery_status': 'delivered'}, format='json')
assert res_deliver.status_code == 200
po_alpha.refresh_from_db()
assert po_alpha.delivery_status == "delivered"
print("[OK] Requirement 3 Validated: Delivery status updated to 'delivered'.")

# Requirement 4 (Success Check): Check eligible POs endpoint, then generate invoice
client.force_authenticate(user=v1_user)
res_eligible = client.get('/api/dashboard/invoices/eligible-pos/')
assert res_eligible.status_code == 200
eligible_ids = [p['id'] for p in res_eligible.data]
assert po_alpha.id in eligible_ids, "po_alpha must be in eligible POs list for invoice generation"

res_inv_success = client.post('/api/dashboard/invoices/', data={
    'purchase_order': po_alpha.id,
    'amount': 100000.00,
    'due_date': '2026-09-01',
    'notes': 'Valid invoice after delivery'
}, format='json')
assert res_inv_success.status_code == 201
inv_id = res_inv_success.data['id']
assert res_inv_success.data['status'] == 'submitted', f"Expected status 'submitted', got '{res_inv_success.data['status']}'"
assert res_inv_success.data['rfq_title'] == 'Office Laptops 2026'
assert res_inv_success.data['purchase_order_number'] == po_alpha.po_number
print(f"[OK] Requirement 4 Validated: Eligible PO fetched, Invoice generated successfully (Invoice ID: {inv_id}, Status: {res_inv_success.data['status']}).")

# Requirement 5: Prevent duplicate invoices for the same Purchase Order.
res_dup_inv = client.post('/api/dashboard/invoices/', data={
    'purchase_order': po_alpha.id,
    'amount': 100000.00,
    'due_date': '2026-09-01',
    'notes': 'Duplicate invoice test'
}, format='json')
assert res_dup_inv.status_code == 400
print("[OK] Requirement 5 Validated: Duplicate invoice creation blocked with 400.")

# Requirement 7 (Gate Check): Payment cannot be processed for pending (unverified) invoice
client.force_authenticate(user=p_user)
res_pay_unverified = client.post('/api/dashboard/payments/', data={
    'invoice': inv_id,
    'amount': 100000.00,
    'payment_date': '2026-08-04',
    'payment_method': 'bank_transfer'
}, format='json')
assert res_pay_unverified.status_code == 400, "Payment on unverified invoice must fail"
print("[OK] Requirement 7 Gate Validated: Payment on unverified invoice blocked.")

# Requirement 6: Officer verifies the invoice.
res_verify = client.post(f'/api/dashboard/invoices/{inv_id}/verify/')
assert res_verify.status_code == 200
inv_obj = Invoice.objects.get(pk=inv_id)
assert inv_obj.status == "verified"
print("[OK] Requirement 6 Validated: Officer verified the invoice.")

# Requirement 7 & 8: Process payment for approved/verified invoice and verify auto PO closure
res_pay_success = client.post('/api/dashboard/payments/', data={
    'invoice': inv_id,
    'amount': 100000.00,
    'payment_date': '2026-08-04',
    'payment_method': 'bank_transfer',
    'transaction_id': 'TXN999888'
}, format='json')
assert res_pay_success.status_code == 201

# Check Invoice & PO statuses
inv_obj.refresh_from_db()
po_alpha.refresh_from_db()
assert inv_obj.status == "paid", f"Expected invoice status 'paid', got '{inv_obj.status}'"
assert po_alpha.status == "closed", f"Expected PO status 'closed', got '{po_alpha.status}'"

print("[OK] Requirement 7 Validated: Payment processed successfully.")
print("[OK] Requirement 8 Validated: Invoice status set to 'paid' and Purchase Order status set to 'closed'.")

print("==================================================================")
print("ALL VENDOR PURCHASE ORDER WORKFLOW REQUIREMENTS PASSED 100%!")
print("==================================================================")
