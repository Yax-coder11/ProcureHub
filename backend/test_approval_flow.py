import os
import json
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')
import django
django.setup()

from django.contrib.auth import get_user_model
from apps.dashboard.models import RFQ, Quotation, PurchaseOrder, Vendor

User = get_user_model()

manager = User.objects.filter(role='manager').first()
if not manager:
    manager = User.objects.create_user(username='testmanager', password='Password123!', role='manager')

proc = User.objects.filter(role='procurement_officer').first()
if not proc:
    proc = User.objects.create_user(username='testproc', password='Password123!', role='procurement_officer')

v_user = User.objects.filter(role='vendor').first()
if not v_user:
    v_user = User.objects.create_user(username='testvendor', password='Password123!', role='vendor')

vendor, _ = Vendor.objects.get_or_create(user=v_user, defaults={'company_name': 'Test Vendor Co', 'contact_email': 'v@example.com'})

print("Users and Vendors verified.")

# Check pending POs
pending_pos = PurchaseOrder.objects.filter(status='pending_approval')
print(f"Pending POs count: {pending_pos.count()}")
for po in pending_pos:
    print(f"PO #{po.id} - {po.po_number} | RFQ: {po.rfq_id} | Status: {po.status}")
