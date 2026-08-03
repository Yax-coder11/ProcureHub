import os
import json
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')
import django
django.setup()

from rest_framework.test import APIClient
from django.contrib.auth import get_user_model
from apps.dashboard.models import RFQ, Quotation, PurchaseOrder, Invoice, Payment, Vendor
from apps.dashboard.reports import (
    get_vendor_performance_df,
    get_rfq_report_df,
    get_quotation_report_df,
    get_po_report_df,
    get_invoice_report_df,
    get_payment_report_df,
    get_monthly_spending_df,
    get_top_vendors_df,
    generate_analytics_summary
)

User = get_user_model()
m_user = User.objects.filter(role='manager').first()
if not m_user:
    m_user = User.objects.create_user(username='test_manager_reports', password='Password123!', role='manager')

print("==================================================================")
print("TESTING PANDAS REPORTS & ANALYTICS ENGINE")
print("==================================================================")

# 1. Test DataFrame generation functions
v_df = get_vendor_performance_df()
print(f"[OK] Vendor Performance DataFrame generated. Shape: {v_df.shape}")

rfq_df = get_rfq_report_df()
print(f"[OK] RFQ Report DataFrame generated. Shape: {rfq_df.shape}")

q_df = get_quotation_report_df()
print(f"[OK] Quotation Report DataFrame generated. Shape: {q_df.shape}")

po_df = get_po_report_df()
print(f"[OK] Purchase Order Report DataFrame generated. Shape: {po_df.shape}")

inv_df = get_invoice_report_df()
print(f"[OK] Invoice Report DataFrame generated. Shape: {inv_df.shape}")

pay_df = get_payment_report_df()
print(f"[OK] Payment Report DataFrame generated. Shape: {pay_df.shape}")

spend_df = get_monthly_spending_df()
print(f"[OK] Monthly Spending DataFrame generated. Shape: {spend_df.shape}")

top_df = get_top_vendors_df(5)
print(f"[OK] Top Vendors DataFrame generated. Shape: {top_df.shape}")

# 2. Test Summary Analytics Generator
summary = generate_analytics_summary()
assert 'kpi' in summary
assert 'monthlySpending' in summary
assert 'topVendors' in summary
print(f"[OK] Summary Analytics Generated: {summary['kpi']}")

# 3. Test API Endpoints
client = APIClient()
client.force_authenticate(user=m_user)

# GET /api/dashboard/reports/analytics/
res_analytics = client.get('/api/dashboard/reports/analytics/')
assert res_analytics.status_code == 200, f"Expected 200, got {res_analytics.status_code}"
print("[OK] GET /api/dashboard/reports/analytics/ returned 200")

# GET /api/dashboard/reports/data/?type=vendor-performance
res_data = client.get('/api/dashboard/reports/data/?type=vendor-performance')
assert res_data.status_code == 200
assert 'rows' in res_data.data
print("[OK] GET /api/dashboard/reports/data/?type=vendor-performance returned 200")

# GET /api/dashboard/reports/export/?type=vendor-performance&format=excel
res_excel = client.get('/api/dashboard/reports/export/?type=vendor-performance&format=excel')
print("Excel export response status:", res_excel.status_code)
if res_excel.status_code != 200:
    print("Excel export content:", res_excel.content)
assert res_excel.status_code == 200
assert res_excel['Content-Type'] == 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
assert len(res_excel.content) > 0
print("[OK] GET /api/dashboard/reports/export/ (Excel) returned binary stream")

# GET /api/dashboard/reports/export/?type=rfq&format=csv
res_csv = client.get('/api/dashboard/reports/export/?type=rfq&format=csv')
assert res_csv.status_code == 200
assert res_csv['Content-Type'] == 'text/csv'
assert len(res_csv.content) > 0
print("[OK] GET /api/dashboard/reports/export/ (CSV) returned binary stream")

print("==================================================================")
print("ALL PANDAS REPORTS & ANALYTICS TESTS PASSED 100%!")
print("==================================================================")
