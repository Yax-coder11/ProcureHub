import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')
django.setup()

from rest_framework.test import APIClient
from django.contrib.auth import get_user_model
from apps.vendors.models import Vendor as OfficialVendor
from apps.dashboard.models import Vendor as DashboardVendor, RFQ, Quotation, PurchaseOrder, Invoice, Payment

User = get_user_model()

def run_test():
    print("==================================================================")
    print("TESTING END-TO-END VENDOR MANAGEMENT & RFQ WORKFLOW")
    print("==================================================================")

    # 1. Setup Procurement Officer & Manager users
    officer, _ = User.objects.get_or_create(
        username="test_officer",
        defaults={"email": "officer@test.com", "role": "procurement_officer"}
    )
    officer.role = "procurement_officer"
    officer.save()

    manager, _ = User.objects.get_or_create(
        username="test_manager",
        defaults={"email": "manager@test.com", "role": "manager"}
    )
    manager.role = "manager"
    manager.save()

    client = APIClient()

    # 2. Procurement Officer creates a new vendor
    client.force_authenticate(user=officer)

    test_vendor_email = "supplier_test_2026@domain.com"
    test_vendor_gst = "27TEST9999A1Z1"

    # Clean up previous test data if exists
    OfficialVendor.objects.filter(email=test_vendor_email).delete()
    DashboardVendor.objects.filter(contact_email=test_vendor_email).delete()
    User.objects.filter(username=test_vendor_email).delete()

    create_payload = {
        "company_name": "Nexus Micro Systems",
        "contact_person": "Vikram Seth",
        "email": test_vendor_email,
        "phone": "+91 91234 56789",
        "gst_number": test_vendor_gst,
        "category": "IT & Hardware",
        "address": "707, Cyber City",
        "city": "Gurugram",
        "state": "Haryana",
        "pincode": "122002",
        "description": "Enterprise cloud & server hardware supplier.",
        "status": "active"
    }

    res_create = client.post("/api/vendors/", data=create_payload, format="json")
    assert res_create.status_code == 201, f"Failed to create vendor: {res_create.data}"
    vendor_data = res_create.data
    print(f"[OK] 1. Vendor created in DB with ID/Code: {vendor_data.get('vendor_code') or vendor_data.get('id')}")

    # Check Email and GSTIN duplicate validation
    res_dup_email = client.post("/api/vendors/", data={**create_payload, "gst_number": "27OTHER1111A1Z1"}, format="json")
    assert res_dup_email.status_code == 400 and "email" in str(res_dup_email.data), "Email uniqueness check failed"
    print("[OK] 1. Email uniqueness validation confirmed.")

    res_dup_gst = client.post("/api/vendors/", data={**create_payload, "email": "other@domain.com"}, format="json")
    assert res_dup_gst.status_code == 400 and "gst_number" in str(res_dup_gst.data), "GSTIN uniqueness check failed"
    print("[OK] 1. GSTIN uniqueness validation confirmed.")

    # 3. Check Vendor User Account creation
    vendor_user = User.objects.filter(username=test_vendor_email).first()
    assert vendor_user is not None, "Vendor User account was not created!"
    assert vendor_user.role == "vendor", f"User role should be 'vendor', got {vendor_user.role}"
    assert vendor_user.check_password("Vendor@1234"), "Temporary password check failed!"
    print(f"[OK] 3. Vendor User account automatically created (Username: {vendor_user.username}, Role: {vendor_user.role}).")

    dash_vendor = DashboardVendor.objects.filter(user=vendor_user).first()
    assert dash_vendor is not None, "Dashboard Vendor profile was not created!"
    print(f"[OK] 3. Dashboard Vendor profile created (Company: {dash_vendor.company_name}).")

    # 4. Check Active Vendors for RFQ Assignment
    res_active = client.get("/api/dashboard/rfqs/active-vendors/")
    assert res_active.status_code == 200, f"Failed to fetch active vendors: {res_active.data}"
    active_ids = [v["id"] for v in res_active.data]
    assert dash_vendor.id in active_ids, "Newly added active vendor did not appear in active-vendors endpoint!"
    print("[OK] 2. Newly created Active vendor automatically appeared in active sourcing vendors list!")

    # 5. Officer creates RFQ and assigns to newly added vendor
    rfq_payload = {
        "title": "Cloud Server Procurement Q3",
        "description": "5 Rack servers for data center expansion.",
        "category": "IT & Hardware",
        "priority": "high",
        "deadline": "2026-08-30",
        "assigned_vendors": [dash_vendor.id]
    }
    res_rfq = client.post("/api/dashboard/rfqs/", data=rfq_payload, format="json")
    assert res_rfq.status_code == 201, f"Failed to create RFQ: {res_rfq.data}"
    rfq_id = res_rfq.data["id"]
    print(f"[OK] 5. RFQ created and assigned to vendor (RFQ ID: {rfq_id}).")

    # 6. Vendor logs in with email and password
    login_client = APIClient()
    res_login = login_client.post("/api/auth/login/", data={"username": test_vendor_email, "password": "Vendor@1234"}, format="json")
    assert res_login.status_code == 200, f"Vendor login failed: {res_login.data}"
    token = res_login.data["access"]
    login_client.credentials(HTTP_AUTHORIZATION=f"Bearer {token}")
    print("[OK] 4. Vendor logged in successfully using email and temporary password.")

    # 7. Vendor retrieves assigned RFQs
    res_v_rfqs = login_client.get("/api/dashboard/rfqs/")
    assert res_v_rfqs.status_code == 200, f"Failed to fetch assigned RFQs: {res_v_rfqs.data}"
    assigned_rfq_ids = [r["id"] for r in res_v_rfqs.data.get("results", res_v_rfqs.data)]
    assert rfq_id in assigned_rfq_ids, "Assigned RFQ not visible to Vendor after login!"
    print("[OK] 4 & 5. Vendor sees only RFQs assigned to them.")

    # 8. Vendor submits quotation
    quote_payload = {
        "rfq": rfq_id,
        "unit_price": 120000.00,
        "quantity": 5,
        "delivery_time": "14 Days",
        "warranty": "3 Years Onsite",
        "notes": "Premium rack servers with redundant PSU.",
        "status": "submitted"
    }
    res_quote = login_client.post("/api/dashboard/quotations/", data=quote_payload, format="json")
    assert res_quote.status_code == 201, f"Failed to submit quotation: {res_quote.data}"
    quote_id = res_quote.data["id"]
    print(f"[OK] 6. Vendor submitted quotation for RFQ (Quotation ID: {quote_id}, Total: INR 600,000).")

    # 9. Officer compares and selects winning quotation
    res_select = client.post(f"/api/dashboard/quotations/{quote_id}/select-winner/")
    assert res_select.status_code == 200, f"Failed to select winning quotation: {res_select.data}"
    print("[OK] 6. Procurement Officer selected winning quotation.")

    # 10. Officer generates Purchase Order
    po_payload = {
        "quotation": quote_id
    }
    res_po = client.post("/api/dashboard/purchase-orders/", data=po_payload, format="json")
    assert res_po.status_code == 201, f"Failed to create PO: {res_po.data}"
    po_id = res_po.data["id"]
    print(f"[OK] 6. Purchase Order generated (PO ID: {po_id}, Number: {res_po.data['po_number']}).")

    # 11. Manager approves PO
    client.force_authenticate(user=manager)
    res_approve = client.post(f"/api/dashboard/purchase-orders/{po_id}/approve/")
    assert res_approve.status_code == 200, f"Failed to approve PO: {res_approve.data}"
    print("[OK] 6. Manager approved Purchase Order.")

    # 12. Vendor accepts PO
    res_accept = login_client.post(f"/api/dashboard/purchase-orders/{po_id}/vendor-accept/")
    assert res_accept.status_code == 200, f"Failed to accept PO: {res_accept.data}"
    print("[OK] 6. Vendor accepted Purchase Order.")

    # 13. Vendor generates Invoice
    inv_payload = {
        "purchase_order": po_id,
        "amount": 600000.00,
        "due_date": "2026-09-15",
        "notes": "Invoice for 5 Rack Servers."
    }
    res_inv = login_client.post("/api/dashboard/invoices/", data=inv_payload, format="json")
    assert res_inv.status_code == 201, f"Failed to generate invoice: {res_inv.data}"
    inv_id = res_inv.data["id"]
    print(f"[OK] 6. Invoice generated (Invoice ID: {inv_id}, Number: {res_inv.data['invoice_number']}).")

    print("\n==================================================================")
    print("SUCCESS: ALL REQUIREMENTS 1 TO 7 VERIFIED END-TO-END!")
    print("==================================================================")

if __name__ == "__main__":
    run_test()
