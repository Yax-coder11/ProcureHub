import io
import pandas as pd
from django.db.models import Count, Sum, F
from django.http import HttpResponse
from .models import RFQ, Quotation, PurchaseOrder, Invoice, Payment, Vendor


def get_vendor_performance_df(user=None):
    """
    Pandas calculation for Vendor Performance:
    Columns: vendor_id, vendor_name, contact_email, status, total_bids, accepted_bids, win_rate_pct, total_po_count, total_po_value, total_paid_amount
    """
    vendors_qs = Vendor.objects.all().values('id', 'company_name', 'contact_email', 'status', 'user__username')
    v_df = pd.DataFrame(list(vendors_qs))

    if v_df.empty:
        return pd.DataFrame(columns=[
            'vendor_id', 'vendor_name', 'contact_email', 'status', 'total_bids', 'accepted_bids',
            'win_rate_pct', 'total_po_count', 'total_po_value', 'total_paid_amount'
        ])

    v_df.rename(columns={'id': 'vendor_id', 'company_name': 'vendor_name'}, inplace=True)

    # Quotes calculation
    quotes_qs = Quotation.objects.all().values('vendor_id', 'id', 'status', 'total_price')
    q_df = pd.DataFrame(list(quotes_qs))

    if not q_df.empty:
        q_stats = q_df.groupby('vendor_id').agg(
            total_bids=('id', 'count'),
            accepted_bids=('status', lambda x: (x == 'selected').sum())
        ).reset_index()
        v_df = pd.merge(v_df, q_stats, on='vendor_id', how='left')
    else:
        v_df['total_bids'] = 0
        v_df['accepted_bids'] = 0

    v_df['total_bids'] = v_df['total_bids'].fillna(0).astype(int)
    v_df['accepted_bids'] = v_df['accepted_bids'].fillna(0).astype(int)
    v_df['win_rate_pct'] = (v_df['accepted_bids'] / v_df['total_bids'].replace(0, 1) * 100).round(1)

    # PO calculation
    po_qs = PurchaseOrder.objects.exclude(status='cancelled').values('vendor_id', 'id', 'total_amount')
    po_df = pd.DataFrame(list(po_qs))

    if not po_df.empty:
        po_stats = po_df.groupby('vendor_id').agg(
            total_po_count=('id', 'count'),
            total_po_value=('total_amount', lambda x: float(x.sum()))
        ).reset_index()
        v_df = pd.merge(v_df, po_stats, on='vendor_id', how='left')
    else:
        v_df['total_po_count'] = 0
        v_df['total_po_value'] = 0.0

    v_df['total_po_count'] = v_df['total_po_count'].fillna(0).astype(int)
    v_df['total_po_value'] = v_df['total_po_value'].fillna(0.0).astype(float)

    # Paid Invoices calculation
    inv_qs = Invoice.objects.filter(status='paid').values('vendor_id', 'amount')
    inv_df = pd.DataFrame(list(inv_qs))

    if not inv_df.empty:
        inv_stats = inv_df.groupby('vendor_id').agg(
            total_paid_amount=('amount', lambda x: float(x.sum()))
        ).reset_index()
        v_df = pd.merge(v_df, inv_stats, on='vendor_id', how='left')
    else:
        v_df['total_paid_amount'] = 0.0

    v_df['total_paid_amount'] = v_df['total_paid_amount'].fillna(0.0).astype(float)

    return v_df


def get_rfq_report_df():
    """
    Pandas calculation for RFQ Report:
    Columns: id, rfq_number, title, category, priority, status, created_by, total_quotations, created_at
    """
    rfq_qs = RFQ.objects.all().values(
        'id', 'rfq_number', 'title', 'category', 'priority', 'status',
        'created_by__username', 'created_at'
    )
    df = pd.DataFrame(list(rfq_qs))

    if df.empty:
        return pd.DataFrame(columns=['id', 'rfq_number', 'title', 'category', 'priority', 'status', 'created_by', 'total_quotations', 'created_at'])

    df.rename(columns={'created_by__username': 'created_by'}, inplace=True)
    df['created_at'] = pd.to_datetime(df['created_at']).dt.strftime('%Y-%m-%d')

    # Count quotations per RFQ
    q_counts = Quotation.objects.values('rfq_id').annotate(total_quotations=Count('id'))
    q_df = pd.DataFrame(list(q_counts))

    if not q_df.empty:
        q_df.rename(columns={'rfq_id': 'id'}, inplace=True)
        df = pd.merge(df, q_df, on='id', how='left')
    else:
        df['total_quotations'] = 0

    df['total_quotations'] = df['total_quotations'].fillna(0).astype(int)
    return df


def get_quotation_report_df():
    """
    Pandas calculation for Quotation Report:
    Columns: id, rfq_number, vendor_name, unit_price, quantity, total_price, status, submitted_at
    """
    q_qs = Quotation.objects.all().values(
        'id', 'rfq__rfq_number', 'vendor__company_name', 'unit_price',
        'quantity', 'total_price', 'status', 'created_at'
    )
    df = pd.DataFrame(list(q_qs))

    if df.empty:
        return pd.DataFrame(columns=['id', 'rfq_number', 'vendor_name', 'unit_price', 'quantity', 'total_price', 'status', 'submitted_at'])

    df.rename(columns={
        'rfq__rfq_number': 'rfq_number',
        'vendor__company_name': 'vendor_name',
        'created_at': 'submitted_at'
    }, inplace=True)

    df['unit_price'] = df['unit_price'].astype(float)
    df['total_price'] = df['total_price'].astype(float)
    df['submitted_at'] = pd.to_datetime(df['submitted_at']).dt.strftime('%Y-%m-%d')
    return df


def get_po_report_df():
    """
    Pandas calculation for Purchase Order Report:
    Columns: id, po_number, rfq_number, vendor_name, total_amount, status, delivery_status, created_at
    """
    po_qs = PurchaseOrder.objects.all().values(
        'id', 'po_number', 'rfq__rfq_number', 'vendor__company_name',
        'total_amount', 'status', 'delivery_status', 'created_at'
    )
    df = pd.DataFrame(list(po_qs))

    if df.empty:
        return pd.DataFrame(columns=['id', 'po_number', 'rfq_number', 'vendor_name', 'total_amount', 'status', 'delivery_status', 'created_at'])

    df.rename(columns={
        'rfq__rfq_number': 'rfq_number',
        'vendor__company_name': 'vendor_name'
    }, inplace=True)

    df['total_amount'] = df['total_amount'].astype(float)
    df['created_at'] = pd.to_datetime(df['created_at']).dt.strftime('%Y-%m-%d')
    return df


def get_invoice_report_df():
    """
    Pandas calculation for Invoice Report:
    Columns: id, invoice_number, po_number, vendor_name, amount, status, due_date, created_at
    """
    inv_qs = Invoice.objects.all().values(
        'id', 'invoice_number', 'purchase_order__po_number', 'vendor__company_name',
        'amount', 'status', 'due_date', 'created_at'
    )
    df = pd.DataFrame(list(inv_qs))

    if df.empty:
        return pd.DataFrame(columns=['id', 'invoice_number', 'po_number', 'vendor_name', 'amount', 'status', 'due_date', 'created_at'])

    df.rename(columns={
        'purchase_order__po_number': 'po_number',
        'vendor__company_name': 'vendor_name'
    }, inplace=True)

    df['amount'] = df['amount'].astype(float)
    df['created_at'] = pd.to_datetime(df['created_at']).dt.strftime('%Y-%m-%d')
    if 'due_date' in df:
        df['due_date'] = pd.to_datetime(df['due_date']).dt.strftime('%Y-%m-%d')
    return df


def get_payment_report_df():
    """
    Pandas calculation for Payment Report:
    Columns: id, payment_number, invoice_number, vendor_name, amount, payment_date, payment_method, remarks
    """
    pay_qs = Payment.objects.all().values(
        'id', 'payment_number', 'invoice__invoice_number', 'invoice__vendor__company_name',
        'amount', 'payment_date', 'payment_method', 'remarks'
    )
    df = pd.DataFrame(list(pay_qs))

    if df.empty:
        return pd.DataFrame(columns=['id', 'payment_number', 'invoice_number', 'vendor_name', 'amount', 'payment_date', 'payment_method', 'remarks'])

    df.rename(columns={
        'invoice__invoice_number': 'invoice_number',
        'invoice__vendor__company_name': 'vendor_name'
    }, inplace=True)

    df['amount'] = df['amount'].astype(float)
    if 'payment_date' in df:
        df['payment_date'] = pd.to_datetime(df['payment_date']).dt.strftime('%Y-%m-%d')
    return df


def get_vendor_monthly_earnings_df(vendor_id):
    """
    Vendor-scoped monthly earnings trajectory.
    Aggregates paid invoices by month for the given vendor.
    Returns columns: month, total_earnings, invoice_count
    """
    inv_qs = Invoice.objects.filter(vendor_id=vendor_id).values(
        'created_at', 'amount', 'status'
    )
    inv_df = pd.DataFrame(list(inv_qs))

    if inv_df.empty:
        return pd.DataFrame(columns=['month', 'total_earnings', 'invoice_count'])

    inv_df['month'] = pd.to_datetime(inv_df['created_at']).dt.strftime('%Y-%m')
    inv_df['amount'] = inv_df['amount'].astype(float)

    # All invoices per month (any status) for submitted count
    all_monthly = inv_df.groupby('month').agg(
        invoice_count=('amount', 'count'),
        total_billed=('amount', 'sum'),
    ).reset_index()

    # Paid invoices per month
    paid_df = inv_df[inv_df['status'] == 'paid']
    if not paid_df.empty:
        paid_monthly = paid_df.groupby('month').agg(
            total_earnings=('amount', 'sum'),
        ).reset_index()
        monthly_df = pd.merge(all_monthly, paid_monthly, on='month', how='left')
    else:
        monthly_df = all_monthly.copy()
        monthly_df['total_earnings'] = 0.0

    monthly_df['total_earnings'] = monthly_df['total_earnings'].fillna(0.0).round(2)
    monthly_df['total_billed'] = monthly_df['total_billed'].fillna(0.0).round(2)
    return monthly_df.sort_values('month')


def get_monthly_spending_df():
    """
    Pandas calculation for Monthly Spending trajectory:
    Aggregates POs and Invoices by month.
    """
    po_qs = PurchaseOrder.objects.exclude(status='cancelled').values('created_at', 'total_amount')
    po_df = pd.DataFrame(list(po_qs))

    if po_df.empty:
        return pd.DataFrame(columns=['month', 'total_po_spending', 'po_count'])

    po_df['month'] = pd.to_datetime(po_df['created_at']).dt.strftime('%Y-%m')
    po_df['total_amount'] = po_df['total_amount'].astype(float)

    monthly_df = po_df.groupby('month').agg(
        total_po_spending=('total_amount', 'sum'),
        po_count=('total_amount', 'count')
    ).reset_index().sort_values('month')

    monthly_df['total_po_spending'] = monthly_df['total_po_spending'].round(2)
    return monthly_df


def get_top_vendors_df(top_n=5):
    """
    Pandas calculation for Top Vendors by PO value.
    """
    v_df = get_vendor_performance_df()
    if v_df.empty:
        return pd.DataFrame(columns=['vendor_name', 'total_po_value', 'total_paid_amount', 'win_rate_pct'])

    top_df = v_df.sort_values('total_po_value', ascending=False).head(top_n)
    return top_df[['vendor_name', 'total_po_value', 'total_paid_amount', 'win_rate_pct']]


def generate_analytics_summary():
    """
    Returns aggregated dictionary for dashboard charts & KPI cards.
    """
    v_df = get_vendor_performance_df()
    po_df = get_po_report_df()
    rfq_df = get_rfq_report_df()
    inv_df = get_invoice_report_df()
    spend_df = get_monthly_spending_df()
    top_v_df = get_top_vendors_df(5)

    total_po_amount = float(po_df['total_amount'].sum()) if not po_df.empty else 0.0
    total_paid_amount = float(inv_df[inv_df['status'] == 'paid']['amount'].sum()) if not inv_df.empty else 0.0

    return {
        "kpi": {
            "totalVendors": int(len(v_df)),
            "totalRFQs": int(len(rfq_df)),
            "totalPOs": int(len(po_df)),
            "totalInvoices": int(len(inv_df)),
            "totalPOSpend": round(total_po_amount, 2),
            "totalPaid": round(total_paid_amount, 2),
        },
        "monthlySpending": spend_df.to_dict(orient='records'),
        "topVendors": top_v_df.to_dict(orient='records'),
        "poStatusBreakdown": po_df['status'].value_counts().to_dict() if not po_df.empty else {},
        "rfqStatusBreakdown": rfq_df['status'].value_counts().to_dict() if not rfq_df.empty else {},
        "invoiceStatusBreakdown": inv_df['status'].value_counts().to_dict() if not inv_df.empty else {},
    }


def export_report_to_response(report_type, file_format='excel'):
    """
    Exports specified report DataFrame to Excel (.xlsx) or CSV (.csv) binary response.
    """
    generators = {
        'vendor-performance': (get_vendor_performance_df, 'Vendor_Performance_Report'),
        'rfq': (get_rfq_report_df, 'RFQ_Report'),
        'quotation': (get_quotation_report_df, 'Quotation_Report'),
        'purchase-order': (get_po_report_df, 'Purchase_Order_Report'),
        'invoice': (get_invoice_report_df, 'Invoice_Report'),
        'payment': (get_payment_report_df, 'Payment_Report'),
        'monthly-spending': (get_monthly_spending_df, 'Monthly_Spending_Report'),
        'top-vendors': (get_top_vendors_df, 'Top_Vendors_Report'),
    }

    if report_type not in generators:
        report_func, filename_base = get_vendor_performance_df, 'Procurement_Report'
    else:
        report_func, filename_base = generators[report_type]

    df = report_func()

    buffer = io.BytesIO()

    if file_format == 'csv':
        df.to_csv(buffer, index=False)
        content_type = 'text/csv'
        filename = f"{filename_base}.csv"
    else:
        with pd.ExcelWriter(buffer, engine='openpyxl') as writer:
            df.to_excel(writer, index=False, sheet_name=report_type.replace('-', ' ').title())
        content_type = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        filename = f"{filename_base}.xlsx"

    buffer.seek(0)
    response = HttpResponse(buffer.getvalue(), content_type=content_type)
    response['Content-Disposition'] = f'attachment; filename="{filename}"'
    return response
