import os
import sys
import django

backend_dir = os.path.dirname(os.path.abspath(__file__))
if backend_dir not in sys.path:
    sys.path.append(backend_dir)

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')
django.setup()

from django.contrib.auth import get_user_model
from apps.dashboard.models import RFQ, Quotation, PurchaseOrder, Invoice, Vendor as DashboardVendor
from apps.vendors.models import Vendor as OfficialVendor, VendorCategory

User = get_user_model()

def seed():
    print("Seeding dashboard data...")
    
    # 1. Get users
    try:
        officer = User.objects.get(username="officer1")
        manager = User.objects.get(username="manager1")
    except User.DoesNotExist as e:
        print(f"Error: Required users not found. Make sure to run seed_users.py first. Details: {e}")
        return

    # Seed vendor A, B, C users
    vendor_users = [
        {"username": "vendor1", "email": "vendor1@example.com", "company_name": "Acme Vendor Corporation", "status": "active", "gst": "27ACME1111A1Z1"},
        {"username": "vendor_a", "email": "vendora@example.com", "company_name": "Vendor A Company", "status": "active", "gst": "27VENDORA1111AZ"},
        {"username": "vendor_b", "email": "vendorb@example.com", "company_name": "Vendor B Company", "status": "active", "gst": "07VENDORB2222BZ"},
        {"username": "vendor_c", "email": "vendorc@example.com", "company_name": "Vendor C Company", "status": "inactive", "gst": "24VENDORC3333CZ"},
    ]

    vendor_profiles = {}

    it_cat = VendorCategory.objects.filter(name__icontains="IT").first() or VendorCategory.objects.first()
    office_cat = VendorCategory.objects.filter(name__icontains="Office").first() or VendorCategory.objects.first()
    raw_cat = VendorCategory.objects.filter(name__icontains="Raw").first() or VendorCategory.objects.first()

    for v_info in vendor_users:
        user, created = User.objects.get_or_create(
            username=v_info["username"],
            defaults={
                "email": v_info["email"],
                "first_name": v_info["username"].capitalize(),
                "last_name": "User",
                "role": "vendor"
            }
        )
        user.set_password("Abc12345")
        user.save()

        # Dashboard Vendor Profile
        dv, created = DashboardVendor.objects.get_or_create(
            user=user,
            defaults={
                "company_name": v_info["company_name"],
                "contact_email": v_info["email"],
                "contact_phone": "+91 98765 43210",
                "status": "active"
            }
        )
        if not created:
            dv.company_name = v_info["company_name"]
            dv.contact_email = v_info["email"]
            dv.save()
        
        vendor_profiles[v_info["username"]] = dv

        # Official Vendor Registry Profile
        cat = it_cat if "A" in v_info["company_name"] or "Acme" in v_info["company_name"] else (office_cat if "B" in v_info["company_name"] else raw_cat)
        ov, created = OfficialVendor.objects.get_or_create(
            company_name=v_info["company_name"],
            defaults={
                "contact_person": user.first_name + " Contact",
                "email": v_info["email"],
                "phone": "+91 98765 43210",
                "gst_number": v_info["gst"],
                "category": cat,
                "address": "123, Business Boulevard",
                "city": "Mumbai",
                "state": "Maharashtra",
                "pincode": "400001",
                "status": v_info["status"]
            }
        )
        if not created:
            ov.status = v_info["status"]
            ov.save()

        print(f"Vendor '{v_info['company_name']}' initialized (Official Status: {v_info['status']})")

    # Clear old data to prevent key conflicts and duplicates
    Invoice.objects.all().delete()
    PurchaseOrder.objects.all().delete()
    Quotation.objects.all().delete()
    RFQ.objects.all().delete()

    # 3. Create RFQs
    rfq1 = RFQ.objects.create(
        title="Laptop Sourcing - Q3",
        description="Requirement for 50 developer laptops.",
        category="IT & Hardware",
        priority="high",
        created_by=officer,
        status="assigned",
        deadline="2026-08-15"
    )
    rfq1.assigned_vendors.set([vendor_profiles["vendor1"], vendor_profiles["vendor_a"], vendor_profiles["vendor_b"]])

    rfq2 = RFQ.objects.create(
        title="Office Furniture Upgrade",
        description="Procurement of ergonomic office chairs and desks.",
        category="Office Supplies",
        priority="medium",
        created_by=officer,
        status="quoted",
        deadline="2026-08-20"
    )
    rfq2.assigned_vendors.set([vendor_profiles["vendor1"], vendor_profiles["vendor_a"]])

    rfq3 = RFQ.objects.create(
        title="Server Rack Cabling",
        description="Structured cabling for datacenter servers.",
        category="IT & Hardware",
        priority="high",
        created_by=officer,
        status="closed",
        deadline="2026-07-05"
    )
    rfq3.assigned_vendors.set([vendor_profiles["vendor1"], vendor_profiles["vendor_b"]])

    rfq4 = RFQ.objects.create(
        title="Industrial Safety Helmets",
        description="100 safety helmets for construction site safety.",
        category="Raw Materials",
        priority="low",
        created_by=officer,
        status="open",
        deadline="2026-09-01"
    )
    # no assignments for rfq4

    print("Created 4 RFQs.")

    # 4. Create Quotations
    q1 = Quotation.objects.create(
        rfq=rfq2,
        vendor=vendor_profiles["vendor1"],
        unit_price=7500,
        quantity=10,
        total_price=75000,
        notes="All chairs are Grade-A ergonomic with a 3-year warranty.",
        status="submitted"
    )
    q2 = Quotation.objects.create(
        rfq=rfq3,
        vendor=vendor_profiles["vendor1"],
        unit_price=95000,
        quantity=1,
        total_price=95000,
        notes="High-quality Cat6 cabling and documentation included.",
        status="accepted"
    )
    print("Created 2 Quotations.")

    # 5. Create Purchase Orders
    po1 = PurchaseOrder.objects.create(
        rfq=rfq3,
        vendor=vendor_profiles["vendor1"],
        created_by=officer,
        approved_by=manager,
        po_number="PO-2026-0001",
        total_amount=95000,
        status="approved",
        notes="Please proceed with cabling installation as agreed."
    )
    po2 = PurchaseOrder.objects.create(
        rfq=rfq3,
        vendor=vendor_profiles["vendor1"],
        created_by=officer,
        approved_by=manager,
        po_number="PO-2026-0002",
        total_amount=120000,
        status="fulfilled",
        notes="Order completed and signed off."
    )
    print("Created 2 Purchase Orders.")

    # 6. Create Invoices
    inv1 = Invoice.objects.create(
        purchase_order=po1,
        vendor=vendor_profiles["vendor1"],
        invoice_number="INV-2026-0001",
        amount=95000,
        due_date="2026-08-30",
        status="submitted",
        notes="Milestone 1 cabling completion invoice."
    )
    inv2 = Invoice.objects.create(
        purchase_order=po2,
        vendor=vendor_profiles["vendor1"],
        invoice_number="INV-2026-0002",
        amount=120000,
        due_date="2026-07-25",
        status="paid",
        notes="Final payment completed."
    )
    print("Created 2 Invoices.")
    print("Seeding dashboard data complete!")

if __name__ == "__main__":
    seed()
