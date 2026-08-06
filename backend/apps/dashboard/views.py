from django.contrib.auth import get_user_model
from rest_framework import permissions
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Invoice, Payment, PurchaseOrder, Quotation, RFQ, Vendor
from .serializers import (
    InvoiceSerializer,
    PaymentSerializer,
    PurchaseOrderSerializer,
    QuotationSerializer,
    RFQSerializer,
    VendorSerializer,
)

User = get_user_model()

# ---------------------------------------------------------------------------
# Sidebar configuration — one source of truth.
# Each item: label, icon (Bootstrap icon class or emoji), path.
# Backend owns the menu so the frontend never needs to know role logic.
# ---------------------------------------------------------------------------

SIDEBAR_CONFIG = {
    "procurement_officer": [
        {"label": "Dashboard",      "icon": "bi-speedometer2",    "path": "/procurement/dashboard"},
        {"label": "Vendors",        "icon": "bi-building",         "path": "/procurement/vendors"},
        {"label": "RFQs",           "icon": "bi-file-earmark-text","path": "/procurement/rfqs"},
        {"label": "Quotations",     "icon": "bi-clipboard-data",   "path": "/procurement/quotations"},
        {"label": "Purchase Orders","icon": "bi-bag-check",        "path": "/procurement/purchase-orders"},
        {"label": "Invoices",       "icon": "bi-receipt",          "path": "/procurement/invoices"},
        {"label": "Payments",       "icon": "bi-credit-card",      "path": "/procurement/payments"},
        {"label": "Reports",        "icon": "bi-bar-chart-line",   "path": "/procurement/reports"},
    ],
    "manager": [
        {"label": "Dashboard",      "icon": "bi-speedometer2",    "path": "/manager/dashboard"},
        {"label": "Approvals",      "icon": "bi-check-circle",     "path": "/manager/approvals"},
        {"label": "Reports",        "icon": "bi-bar-chart-line",   "path": "/manager/reports"},
    ],
    "vendor": [
        {"label": "Dashboard",      "icon": "bi-speedometer2",    "path": "/vendor/dashboard"},
        {"label": "Assigned RFQs",  "icon": "bi-file-earmark-text","path": "/vendor/rfqs"},
        {"label": "My Quotations",  "icon": "bi-clipboard-data",   "path": "/vendor/quotations"},
        {"label": "Purchase Orders","icon": "bi-bag-check",        "path": "/vendor/purchase-orders"},
        {"label": "Invoices",       "icon": "bi-receipt",          "path": "/vendor/invoices"},
        {"label": "Profile",        "icon": "bi-person-circle",    "path": "/vendor/profile"},
    ],
}

# ---------------------------------------------------------------------------
# Quick actions per role — returned to the frontend as plain data.
# ---------------------------------------------------------------------------

QUICK_ACTIONS_CONFIG = {
    "procurement_officer": [
        {"label": "Create RFQ",          "path": "/procurement/rfqs",           "tone": "primary"},
        {"label": "Add Vendor",          "path": "/procurement/vendors",        "tone": "outline-secondary"},
        {"label": "Compare Quotations",  "path": "/procurement/quotations",     "tone": "outline-secondary"},
    ],
    "manager": [
        {"label": "Pending Approvals", "path": "/manager/approvals", "tone": "primary"},
        {"label": "View Reports",      "path": "/manager/reports",   "tone": "outline-secondary"},
    ],
    "vendor": [
        {"label": "Submit Quotation",    "path": "/vendor/quotations",         "tone": "primary"},
        {"label": "Track Purchase Order","path": "/vendor/purchase-orders",    "tone": "outline-secondary"},
        {"label": "Download Invoice",    "path": "/vendor/invoices",           "tone": "outline-secondary"},
    ],
}


def _build_charts_data(user):
    from django.db import models as db_models

    if user.role == "vendor":
        return _build_vendor_charts_data(user)

    # ── Procurement Officer / Manager / Admin charts (system-wide) ──────────

    # 1. RFQ Status distribution
    rfq_counts = RFQ.objects.values("status").annotate(count=db_models.Count("id"))
    rfq_status_dict = {item["status"]: item["count"] for item in rfq_counts}

    # 2. Purchase Order Status distribution
    po_counts = PurchaseOrder.objects.values("status").annotate(count=db_models.Count("id"))
    po_status_dict = {item["status"]: item["count"] for item in po_counts}

    # 3. Invoice Status distribution
    inv_counts = Invoice.objects.values("status").annotate(count=db_models.Count("id"))
    inv_status_dict = {item["status"]: item["count"] for item in inv_counts}

    # 4. Payment Status distribution
    pay_counts = Payment.objects.values("payment_method").annotate(count=db_models.Count("id"))
    pay_status_dict = {item["payment_method"]: item["count"] for item in pay_counts}
    pay_status_dict["completed"] = Payment.objects.filter(status="completed").count()

    # 5 & 6. Monthly Spending & Vendor Performance from Pandas Engine
    try:
        from .reports import get_monthly_spending_df, get_top_vendors_df
        monthly_spending_records = get_monthly_spending_df().to_dict(orient="records")
        top_vendors_records = get_top_vendors_df(5).to_dict(orient="records")
    except Exception:
        monthly_spending_records = []
        top_vendors_records = []

    return {
        "rfq_status": rfq_status_dict,
        "po_status": po_status_dict,
        "invoice_status": inv_status_dict,
        "payment_status": pay_status_dict,
        "monthly_spending": monthly_spending_records,
        "vendor_performance": top_vendors_records,
    }


def _build_vendor_charts_data(user):
    """
    Returns chart data scoped exclusively to the logged-in vendor.
    All queries are filtered by the vendor's profile — no system-wide data leaks.
    """
    from django.db import models as db_models

    # Resolve vendor profile (auto-create if missing, same as _build_vendor)
    try:
        vendor = user.vendor_profile
    except Vendor.DoesNotExist:
        vendor = Vendor.objects.create(
            user=user,
            company_name=user.username.capitalize() + " Company",
            contact_email=user.email or "vendor@example.com",
            status="active",
        )

    # 1. My RFQ Status distribution — only RFQs assigned to this vendor
    rfq_counts = (
        RFQ.objects
        .filter(assigned_vendors=vendor)
        .values("status")
        .annotate(count=db_models.Count("id"))
    )
    rfq_status_dict = {item["status"]: item["count"] for item in rfq_counts}

    # 2. My Quotation Status distribution
    quote_counts = (
        Quotation.objects
        .filter(vendor=vendor)
        .values("status")
        .annotate(count=db_models.Count("id"))
    )
    quotation_status_dict = {item["status"]: item["count"] for item in quote_counts}

    # 3. My Purchase Order Status distribution
    po_counts = (
        PurchaseOrder.objects
        .filter(vendor=vendor)
        .values("status")
        .annotate(count=db_models.Count("id"))
    )
    po_status_dict = {item["status"]: item["count"] for item in po_counts}

    # 4. My Invoice Status distribution
    inv_counts = (
        Invoice.objects
        .filter(vendor=vendor)
        .values("status")
        .annotate(count=db_models.Count("id"))
    )
    inv_status_dict = {item["status"]: item["count"] for item in inv_counts}

    # 5. My Delivery Status distribution (from POs)
    delivery_counts = (
        PurchaseOrder.objects
        .filter(vendor=vendor)
        .exclude(status="cancelled")
        .values("delivery_status")
        .annotate(count=db_models.Count("id"))
    )
    delivery_status_dict = {item["delivery_status"]: item["count"] for item in delivery_counts}

    # 6. My Monthly Earnings (paid invoices grouped by month)
    try:
        from .reports import get_vendor_monthly_earnings_df
        monthly_earnings_records = get_vendor_monthly_earnings_df(vendor.id).to_dict(orient="records")
    except Exception:
        monthly_earnings_records = []

    return {
        "rfq_status": rfq_status_dict,
        "quotation_status": quotation_status_dict,
        "po_status": po_status_dict,
        "invoice_status": inv_status_dict,
        "delivery_status": delivery_status_dict,
        "monthly_earnings": monthly_earnings_records,
        # Explicitly absent: payment_status, monthly_spending, vendor_performance
        # Those are system-wide procurement officer metrics, not vendor metrics.
    }


class DashboardView(APIView):
    """
    Single unified dashboard endpoint.
    Returns sidebar config, stats, activities, quick actions, and charts
    for the authenticated user's role — everything in one request.
    """

    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        user = request.user
        role = user.role

        builder = _ROLE_BUILDERS.get(role, _noop)
        stats, activities = builder(user)
        charts = _build_charts_data(user)

        return Response({
            "role": role,
            "sidebar": SIDEBAR_CONFIG.get(role, []),
            "quick_actions": QUICK_ACTIONS_CONFIG.get(role, []),
            "stats": stats,
            "activities": activities,
            "charts": charts,
        })


# ---------------------------------------------------------------------------
# Legacy endpoints — kept intact so existing integrations don't break.
# ---------------------------------------------------------------------------

class DashboardStatsView(APIView):
    """
    Returns role-specific statistics sourced entirely from the database.
    No hardcoded values — every count is a live DB query.
    """

    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        user = request.user
        role = user.role
        builder = _ROLE_BUILDERS.get(role, _noop)
        stats, _ = builder(user)
        return Response({"role": role, "stats": stats})


class DashboardActivityView(APIView):
    """
    Returns role-specific recent activity list sourced from the database.
    Returns up to 10 most recent items per section for the logged-in user's role.
    """

    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        user = request.user
        role = user.role
        builder = _ROLE_BUILDERS.get(role, _noop)
        _, activities = builder(user)
        return Response({"role": role, "activities": activities})


# ---------------------------------------------------------------------------
# Internal builder functions — each returns (stats_list, activities_list).
# ---------------------------------------------------------------------------

def _noop(_user):
    return [], []


def _build_admin(user):
    stats = [
        {
            "key": "total_users",
            "title": "Total Users",
            "value": User.objects.count(),
            "detail": f"{User.objects.filter(is_active=True).count()} active",
            "icon": "bi-people",
            "tone": "primary",
        },
        {
            "key": "total_vendors",
            "title": "Total Vendors",
            "value": Vendor.objects.count(),
            "detail": f"{Vendor.objects.filter(status='active').count()} active",
            "icon": "bi-building",
            "tone": "info",
        },
        {
            "key": "open_rfqs",
            "title": "Open RFQs",
            "value": RFQ.objects.exclude(status__in=["approved", "closed", "rejected"]).count(),
            "detail": f"{RFQ.objects.filter(status='open').count()} unassigned",
            "icon": "bi-file-earmark-text",
            "tone": "warning",
        },
        {
            "key": "pending_approvals",
            "title": "Pending Approvals",
            "value": PurchaseOrder.objects.filter(status="pending_approval").count(),
            "detail": "Purchase orders awaiting approval",
            "icon": "bi-check-circle",
            "tone": "danger",
        },
        {
            "key": "purchase_orders",
            "title": "Purchase Orders",
            "value": PurchaseOrder.objects.count(),
            "detail": f"{PurchaseOrder.objects.filter(status='approved').count()} approved",
            "icon": "bi-bag-check",
            "tone": "success",
        },
        {
            "key": "total_invoices",
            "title": "Invoices",
            "value": Invoice.objects.count(),
            "detail": f"{Invoice.objects.filter(status='pending_payment').count()} pending payment",
            "icon": "bi-receipt",
            "tone": "secondary",
        },
    ]

    rfqs = RFQ.objects.select_related("created_by").prefetch_related("assigned_vendors").order_by("-created_at")[:10]
    pos = PurchaseOrder.objects.select_related("vendor", "created_by").order_by("-created_at")[:10]

    activities = [
        {
            "section": "Recent RFQs",
            "columns": [
                {"key": "title",               "label": "Title"},
                {"key": "created_by_username", "label": "Created By"},
                {"key": "vendor_name",         "label": "Assigned Vendor"},
                {"key": "status",              "label": "Status"},
                {"key": "created_at",          "label": "Date"},
            ],
            "rows": RFQSerializer(rfqs, many=True).data,
        },
        {
            "section": "Recent Purchase Orders",
            "columns": [
                {"key": "po_number",           "label": "PO Number"},
                {"key": "vendor_name",         "label": "Vendor"},
                {"key": "total_amount",        "label": "Amount"},
                {"key": "status",              "label": "Status"},
                {"key": "created_by_username", "label": "Requested By"},
            ],
            "rows": PurchaseOrderSerializer(pos, many=True).data,
        },
    ]

    return stats, activities


def _build_procurement(user):
    stats = [
        {
            "key": "active_vendors",
            "title": "Active Vendors",
            "value": Vendor.objects.filter(status="active").count(),
            "detail": "Available for assignment",
            "icon": "bi-building",
            "tone": "success",
        },
        {
            "key": "open_rfqs",
            "title": "Open RFQs",
            "value": RFQ.objects.filter(status="open").count(),
            "detail": "Not yet assigned to vendors",
            "icon": "bi-file-earmark-text",
            "tone": "primary",
        },
        {
            "key": "pending_quotations",
            "title": "Pending Quotations",
            "value": Quotation.objects.filter(status__in=["submitted", "under_review"]).count(),
            "detail": "Awaiting review or comparison",
            "icon": "bi-clipboard-data",
            "tone": "warning",
        },
        {
            "key": "purchase_orders",
            "title": "Purchase Orders",
            "value": PurchaseOrder.objects.count(),
            "detail": f"{PurchaseOrder.objects.filter(status='pending_approval').count()} awaiting approval",
            "icon": "bi-bag-check",
            "tone": "info",
        },
        {
            "key": "total_invoices",
            "title": "Invoices",
            "value": Invoice.objects.count(),
            "detail": f"{Invoice.objects.filter(status='pending_payment').count()} pending payment",
            "icon": "bi-receipt",
            "tone": "secondary",
        },
    ]

    open_rfqs = (
        RFQ.objects.filter(status__in=["open", "assigned", "comparison_pending"])
        .select_related("created_by")
        .prefetch_related("assigned_vendors")
        .order_by("-created_at")[:10]
    )
    recent_pos = (
        PurchaseOrder.objects.select_related("vendor", "created_by")
        .order_by("-created_at")[:5]
    )

    activities = [
        {
            "section": "Active RFQs",
            "columns": [
                {"key": "title",               "label": "Title"},
                {"key": "vendor_name",         "label": "Assigned Vendor"},
                {"key": "deadline",            "label": "Deadline"},
                {"key": "status",              "label": "Status"},
            ],
            "rows": RFQSerializer(open_rfqs, many=True).data,
        },
        {
            "section": "Recent Procurement Activity",
            "columns": [
                {"key": "po_number",           "label": "PO Number"},
                {"key": "vendor_name",         "label": "Vendor"},
                {"key": "total_amount",        "label": "Amount"},
                {"key": "status",              "label": "Status"},
            ],
            "rows": PurchaseOrderSerializer(recent_pos, many=True).data,
        },
    ]

    return stats, activities


def _build_manager(user):
    stats = [
        {
            "key": "pending_approvals",
            "title": "Pending Approvals",
            "value": PurchaseOrder.objects.filter(status="pending_approval").count(),
            "detail": "Purchase orders awaiting your review",
            "icon": "bi-hourglass-split",
            "tone": "warning",
        },
        {
            "key": "approved_pos",
            "title": "Approved Today",
            "value": PurchaseOrder.objects.filter(
                status="approved",
                updated_at__date=_today(),
            ).count(),
            "detail": "Purchase orders approved today",
            "icon": "bi-check-circle",
            "tone": "success",
        },
        {
            "key": "rejected_pos",
            "title": "Rejected Today",
            "value": PurchaseOrder.objects.filter(
                status="rejected",
                updated_at__date=_today(),
            ).count(),
            "detail": "Purchase orders rejected today",
            "icon": "bi-x-circle",
            "tone": "danger",
        },
        {
            "key": "rfqs_in_comparison",
            "title": "RFQs in Comparison",
            "value": RFQ.objects.filter(status="comparison_pending").count(),
            "detail": "Awaiting vendor comparison decision",
            "icon": "bi-bar-chart-line",
            "tone": "info",
        },
    ]

    pending_pos = (
        PurchaseOrder.objects.filter(status="pending_approval")
        .select_related("vendor", "created_by")
        .order_by("-created_at")[:10]
    )
    comparison_rfqs = (
        RFQ.objects.filter(status="comparison_pending")
        .select_related("created_by")
        .prefetch_related("assigned_vendors")
        .order_by("-created_at")[:5]
    )

    activities = [
        {
            "section": "Approval Queue",
            "columns": [
                {"key": "po_number",           "label": "PO Number"},
                {"key": "vendor_name",         "label": "Vendor"},
                {"key": "total_amount",        "label": "Amount"},
                {"key": "status",              "label": "Status"},
                {"key": "created_by_username", "label": "Requested By"},
            ],
            "rows": PurchaseOrderSerializer(pending_pos, many=True).data,
        },
        {
            "section": "RFQs in Comparison",
            "columns": [
                {"key": "title",               "label": "RFQ Title"},
                {"key": "created_by_username", "label": "Created By"},
                {"key": "vendor_name",         "label": "Assigned Vendor"},
                {"key": "status",              "label": "Status"},
            ],
            "rows": RFQSerializer(comparison_rfqs, many=True).data,
        },
    ]

    return stats, activities


def _build_vendor(user):
    # Ensure vendor profile exists for the user
    try:
        vendor = user.vendor_profile
    except Vendor.DoesNotExist:
        vendor = Vendor.objects.create(
            user=user,
            company_name=user.username.capitalize() + " Company",
            contact_email=user.email or "vendor@example.com",
            status="active"
        )

    stats = [
        {
            "key": "total_rfqs_assigned",
            "title": "Total RFQs Assigned",
            "value": RFQ.objects.filter(assigned_vendors=vendor).count(),
            "detail": "All-time assignments",
            "icon": "bi-file-earmark-text",
            "tone": "primary",
        },
        {
            "key": "pending_rfqs",
            "title": "Pending RFQs",
            "value": RFQ.objects.filter(assigned_vendors=vendor, status__in=["open", "assigned"]).count(),
            "detail": "Awaiting quotations",
            "icon": "bi-hourglass-split",
            "tone": "warning",
        },
        {
            "key": "submitted_quotations",
            "title": "Submitted Quotations",
            "value": Quotation.objects.filter(vendor=vendor).exclude(status="draft").count(),
            "detail": "Active bids submitted",
            "icon": "bi-clipboard-data",
            "tone": "info",
        },
        {
            "key": "active_pos",
            "title": "Active Purchase Orders",
            "value": PurchaseOrder.objects.filter(vendor=vendor, status="approved").count(),
            "detail": "Approved and in-progress",
            "icon": "bi-bag-check",
            "tone": "success",
        },
        {
            "key": "pending_invoices",
            "title": "Pending Invoices",
            "value": Invoice.objects.filter(vendor=vendor, status__in=["pending", "pending_payment", "submitted", "verified"]).count(),
            "detail": "Unpaid invoices total",
            "icon": "bi-receipt",
            "tone": "danger",
        },
        {
            "key": "completed_orders",
            "title": "Completed Orders",
            "value": PurchaseOrder.objects.filter(vendor=vendor, status="fulfilled").count(),
            "detail": "Fulfilled purchase orders",
            "icon": "bi-check2-circle",
            "tone": "secondary",
        },
    ]

    # Chronological Activity Timeline Query
    from django.utils import timezone
    activities_list = []

    # 1. RFQs
    rfqs = RFQ.objects.filter(assigned_vendors=vendor).order_by("-updated_at")[:10]
    for rfq in rfqs:
        activities_list.append({
            "action": f"RFQ Assigned: {rfq.title}",
            "detail": f"RFQ current status: {rfq.status.upper()}",
            "status": rfq.status,
            "timestamp": rfq.updated_at
        })

    # 2. Quotations
    quotations_query = Quotation.objects.filter(vendor=vendor).select_related("rfq").order_by("-updated_at")[:10]
    for q in quotations_query:
        activities_list.append({
            "action": f"Quotation {q.status.upper()}",
            "detail": f"Bid for RFQ: {q.rfq.title if q.rfq else 'N/A'}",
            "status": q.status,
            "timestamp": q.updated_at
        })

    # 3. Purchase Orders
    pos = PurchaseOrder.objects.filter(vendor=vendor, status__in=["approved", "fulfilled", "cancelled"]).order_by("-updated_at")[:10]
    for po in pos:
        activities_list.append({
            "action": f"Purchase Order Received: PO #{po.po_number}",
            "detail": f"Status: {po.status.upper()} | Amount: ${po.total_amount}",
            "status": po.status,
            "timestamp": po.updated_at
        })

    # 4. Invoices
    invoices = Invoice.objects.filter(vendor=vendor).select_related("purchase_order").order_by("-updated_at")[:10]
    for inv in invoices:
        activities_list.append({
            "action": f"Invoice Raised: #{inv.invoice_number}",
            "detail": f"Status: {inv.status.upper()} | Amount: ${inv.amount}",
            "status": inv.status,
            "timestamp": inv.updated_at
        })

    # Sort all by timestamp descending, pick top 10
    activities_list.sort(key=lambda x: x["timestamp"] if x["timestamp"] else timezone.now(), reverse=True)
    
    recent_activity_rows = []
    for act in activities_list[:10]:
        recent_activity_rows.append({
            "action": act["action"],
            "detail": act["detail"],
            "status": act["status"],
            "created_at": act["timestamp"].isoformat() if act["timestamp"] else None
        })

    # Recent assigned RFQs
    assigned_rfqs = RFQ.objects.filter(assigned_vendors=vendor).order_by("-created_at")[:10]

    # Recent Purchase Orders
    recent_pos = PurchaseOrder.objects.filter(vendor=vendor, status__in=["approved", "fulfilled", "cancelled"]).order_by("-created_at")[:10]

    activities = [
        {
            "section": "Recent Activity",
            "columns": [
                {"key": "action",     "label": "Activity"},
                {"key": "detail",     "label": "Detail"},
                {"key": "status",     "label": "Status"},
                {"key": "created_at", "label": "Date"},
            ],
            "rows": recent_activity_rows,
        },
        {
            "section": "Recent RFQs",
            "columns": [
                {"key": "title",               "label": "RFQ Title"},
                {"key": "created_by_username", "label": "Created By"},
                {"key": "deadline",            "label": "Deadline"},
                {"key": "status",              "label": "Status"},
            ],
            "rows": RFQSerializer(assigned_rfqs, many=True).data,
        },
        {
            "section": "Recent Purchase Orders",
            "columns": [
                {"key": "po_number",           "label": "PO Number"},
                {"key": "total_amount",        "label": "Amount"},
                {"key": "status",              "label": "Status"},
                {"key": "created_by_username", "label": "Requested By"},
                {"key": "created_at",          "label": "Date"},
            ],
            "rows": PurchaseOrderSerializer(recent_pos, many=True).data,
        },
    ]

    return stats, activities


def _vendor_no_profile():
    return [
        {
            "key": "assigned_rfqs",
            "title": "Assigned RFQs",
            "value": 0,
            "detail": "Complete your vendor profile to get started",
            "icon": "bi-file-earmark-text",
            "tone": "primary",
        },
    ]


# Map role → builder function
_ROLE_BUILDERS = {
    "admin": _build_admin,
    "procurement_officer": _build_procurement,
    "manager": _build_manager,
    "vendor": _build_vendor,
}


# ---------------------------------------------------------------------------
# Utility
# ---------------------------------------------------------------------------

def _today():
    from django.utils import timezone
    return timezone.localdate()


# ── Unified RFQ Sourcing & Quotations Views ───────────────────────────────

from rest_framework import generics, permissions, viewsets, serializers as drf_serializers
from rest_framework.decorators import action
from rest_framework.pagination import PageNumberPagination
from django.db import models as db_models
from rest_framework.exceptions import PermissionDenied

class RFQPagination(PageNumberPagination):
    page_size = 10
    page_size_query_param = "page_size"
    max_page_size = 100

class RFQViewSet(viewsets.ModelViewSet):
    serializer_class = RFQSerializer
    permission_classes = [permissions.IsAuthenticated]
    pagination_class = RFQPagination

    def get_queryset(self):
        user = self.request.user
        if user.role == "vendor":
            try:
                vendor = user.vendor_profile
            except Vendor.DoesNotExist:
                return RFQ.objects.none()
            queryset = RFQ.objects.filter(assigned_vendors=vendor)
        else:
            # procurement officer, manager, admin see all RFQs
            queryset = RFQ.objects.all()

        queryset = queryset.select_related("created_by").prefetch_related("assigned_vendors")

        # Apply search matching RFQ Number, Title, or Description
        search = self.request.query_params.get("search")
        if search:
            queryset = queryset.filter(
                db_models.Q(title__icontains=search) | 
                db_models.Q(rfq_number__icontains=search) | 
                db_models.Q(description__icontains=search)
            )
            
        # Apply status filter
        status = self.request.query_params.get("status")
        if status and status != "all":
            queryset = queryset.filter(status=status)
            
        # Apply priority filter
        priority = self.request.query_params.get("priority")
        if priority and priority != "all":
            queryset = queryset.filter(priority=priority)
            
        # Apply category filter
        category = self.request.query_params.get("category")
        if category and category != "all":
            queryset = queryset.filter(category=category)

        # Apply sorting
        sort_by = self.request.query_params.get("sort_by", "-created_at")
        if not sort_by:
            sort_by = self.request.query_params.get("ordering", "-created_at")
        allowed_sorts = {
            "rfq_number": "rfq_number",
            "-rfq_number": "-rfq_number",
            "title": "title",
            "-title": "-title",
            "deadline": "deadline",
            "-deadline": "-deadline",
            "created_at": "created_at",
            "-created_at": "-created_at",
            "status": "status",
            "-status": "-status",
            "priority": "priority",
            "-priority": "-priority",
            "assigned_date": "assigned_date",
            "-assigned_date": "-assigned_date"
        }
        order_field = allowed_sorts.get(sort_by, "-created_at")
        queryset = queryset.order_by(order_field)
        
        return queryset

    def perform_create(self, serializer):
        if self.request.user.role not in ["procurement_officer", "admin"]:
            raise PermissionDenied("Only procurement officers or admins can create RFQs.")
        serializer.save(created_by=self.request.user)

    def perform_update(self, serializer):
        if self.request.user.role not in ["procurement_officer", "admin", "manager"]:
            raise PermissionDenied("Only procurement officers, managers, or admins can edit RFQs.")
        serializer.save()

    def perform_destroy(self, instance):
        if self.request.user.role not in ["procurement_officer", "admin"]:
            raise PermissionDenied("Only procurement officers or admins can delete RFQs.")
        instance.delete()

    @action(detail=False, methods=["get"], url_path="active-vendors")
    def active_vendors(self, request):
        from apps.vendors.models import Vendor as OfficialVendor
        from apps.vendors.serializers import VendorWriteSerializer
        
        # Sync all active vendors in registry to ensure user & dashboard profiles exist
        active_official = OfficialVendor.objects.filter(status="active")
        serializer = VendorWriteSerializer()
        for ov in active_official:
            try:
                serializer._sync_vendor_account(ov)
            except Exception:
                pass

        # Return active dashboard vendor profiles
        vendors = Vendor.objects.filter(status="active").order_by("company_name")
        return Response([
            {
                "id": v.id,
                "company_name": v.company_name,
                "contact_email": v.contact_email
            } for v in vendors
        ])



# ── Quotation Module Endpoints ────────────────────────────────────────────

class QuotationPagination(PageNumberPagination):
    page_size = 10
    page_size_query_param = "page_size"
    max_page_size = 100

class VendorQuotationListCreateView(generics.ListCreateAPIView):
    serializer_class = QuotationSerializer
    permission_classes = [permissions.IsAuthenticated]
    pagination_class = QuotationPagination

    def get_queryset(self):
        user = self.request.user
        if user.role == "vendor":
            try:
                vendor = user.vendor_profile
            except Vendor.DoesNotExist:
                return Quotation.objects.none()
            queryset = Quotation.objects.filter(vendor=vendor).select_related("rfq", "vendor")
        else:
            # procurement officer, manager, admin see all quotations
            queryset = Quotation.objects.all().select_related("rfq", "vendor")
            
        # Filter by RFQ
        rfq_param = self.request.query_params.get("rfq")
        if rfq_param:
            queryset = queryset.filter(rfq_id=rfq_param)

        # Filter by Vendor
        vendor_param = self.request.query_params.get("vendor")
        if vendor_param:
            queryset = queryset.filter(vendor_id=vendor_param)

        # Apply search matching RFQ Title, RFQ Number, or Notes
        search = self.request.query_params.get("search")
        if search:
            queryset = queryset.filter(
                db_models.Q(rfq__title__icontains=search) |
                db_models.Q(rfq__rfq_number__icontains=search) |
                db_models.Q(notes__icontains=search)
            )
            
        # Apply status filter
        status = self.request.query_params.get("status")
        if status and status != "all":
            queryset = queryset.filter(status=status)
            
        # Apply sorting
        sort_by = self.request.query_params.get("sort_by", "-created_at")
        allowed_sorts = {
            "created_at": "created_at",
            "-created_at": "-created_at",
            "submitted_at": "submitted_at",
            "-submitted_at": "-submitted_at",
            "total_price": "total_price",
            "-total_price": "-total_price",
            "status": "status",
            "-status": "-status",
        }
        order_field = allowed_sorts.get(sort_by, "-created_at")
        queryset = queryset.order_by(order_field)
        
        return queryset

    def perform_create(self, serializer):
        user = self.request.user
        if user.role != "vendor":
            raise drf_serializers.ValidationError({"detail": "Only vendors can submit quotations."})
        try:
            vendor = user.vendor_profile
        except Vendor.DoesNotExist:
            raise drf_serializers.ValidationError({"detail": "Vendor profile not found."})
            
        rfq_id = self.request.data.get("rfq")
        if not rfq_id:
            raise drf_serializers.ValidationError({"rfq": "This field is required."})
            
        try:
            rfq = RFQ.objects.get(pk=rfq_id)
        except (RFQ.DoesNotExist, ValueError, TypeError):
            raise drf_serializers.ValidationError({"rfq": "Selected RFQ does not exist."})
            
        # Check assignment
        if not rfq.assigned_vendors.filter(id=vendor.id).exists():
            raise drf_serializers.ValidationError({"rfq": "This RFQ is not assigned to your account."})
            
        # Check if already submitted for this vendor and RFQ combination
        if Quotation.objects.filter(rfq=rfq, vendor=vendor).exists():
            raise drf_serializers.ValidationError({"rfq": "You have already submitted a quotation for this RFQ."})
            
        # Check deadline
        from django.utils import timezone
        if rfq.deadline and timezone.localdate() > rfq.deadline:
            raise drf_serializers.ValidationError({"rfq": "The deadline for this RFQ has already passed."})

        serializer.save(vendor=vendor)


class VendorQuotationDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = QuotationSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if user.role == "vendor":
            try:
                vendor = user.vendor_profile
            except Vendor.DoesNotExist:
                return Quotation.objects.none()
            return Quotation.objects.filter(vendor=vendor).select_related("rfq", "vendor")
        else:
            return Quotation.objects.all().select_related("rfq", "vendor")

    def perform_update(self, serializer):
        user = self.request.user
        instance = self.get_object()
        rfq = instance.rfq
        
        if user.role == "vendor":
            # Check deadline
            from django.utils import timezone
            if rfq.deadline and timezone.localdate() > rfq.deadline:
                raise drf_serializers.ValidationError({"detail": "Cannot update quotation. The RFQ deadline has already passed."})
                
            # Check status (editable only if draft or submitted)
            if instance.status not in ["draft", "submitted"]:
                raise drf_serializers.ValidationError({"detail": f"Cannot update quotation once it is {instance.status.upper()}."})
                
            serializer.save()
        else:
            # procurement / admin can update status
            serializer.save()


class VendorQuotationStatsView(generics.GenericAPIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, *args, **kwargs):
        user = request.user
        if user.role == "vendor":
            try:
                vendor = user.vendor_profile
            except Vendor.DoesNotExist:
                return Response({"total": 0, "draft": 0, "submitted": 0, "accepted": 0, "rejected": 0})
            qs = Quotation.objects.filter(vendor=vendor)
        else:
            qs = Quotation.objects.all()

        return Response({
            "total": qs.count(),
            "draft": qs.filter(status="draft").count(),
            "submitted": qs.filter(status="submitted").count(),
            "selected": qs.filter(status="selected").count(),
            "accepted": qs.filter(status__in=["accepted", "selected"]).count(),
            "rejected": qs.filter(status="rejected").count()
        })


class SelectWinningQuotationView(generics.GenericAPIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk, *args, **kwargs):
        user = request.user
        if user.role not in ["procurement_officer", "manager", "admin"]:
            raise PermissionDenied("Only procurement officers, managers, or admins can select a winning quotation.")

        from django.shortcuts import get_object_or_404
        from django.db import transaction
        from django.utils import timezone

        quotation = get_object_or_404(Quotation, pk=pk)
        rfq = quotation.rfq

        # Guard: only submitted quotations can be selected as winner
        if quotation.status not in ["submitted", "under_review"]:
            return Response(
                {"detail": f"Cannot select a winner from a quotation with status '{quotation.status}'. Only submitted quotations are eligible."},
                status=400,
            )

        # Guard: block if a different winner has already been finalised
        existing_selected = (
            Quotation.objects.filter(rfq=rfq, status__in=["selected", "accepted"])
            .exclude(pk=quotation.pk)
            .first()
        )
        if existing_selected:
            return Response(
                {"detail": f"A winning quotation (ID: {existing_selected.id}, Vendor: {existing_selected.vendor.company_name}) has already been finalised for this RFQ. Reset the selection before choosing a new winner."},
                status=400,
            )

        with transaction.atomic():
            # Mark this quotation as the selected winner
            quotation.status = "selected"
            if not quotation.submitted_at:
                quotation.submitted_at = timezone.now()
            quotation.save(update_fields=["status", "submitted_at", "updated_at"])

            # Reject every other quotation for this RFQ
            Quotation.objects.filter(rfq=rfq).exclude(id=quotation.id).update(
                status="rejected", updated_at=timezone.now()
            )

            # Advance the RFQ status to approved
            rfq.status = "approved"
            rfq.save(update_fields=["status", "updated_at"])

        return Response({
            "detail": f"Quotation {quotation.id} selected as winner. RFQ {rfq.rfq_number} updated to APPROVED.",
            "quotation_id": quotation.id,
            "rfq_id": rfq.id,
            "rfq_number": rfq.rfq_number,
            "rfq_status": rfq.status,
            "vendor_name": quotation.vendor.company_name,
            "total_price": str(quotation.total_price),
        }, status=200)


class RFQQuotationComparisonView(generics.GenericAPIView):
    """
    GET /dashboard/rfqs/<rfq_pk>/compare-quotations/
    Returns only SUBMITTED quotations for a given RFQ so the Procurement Officer
    can perform a side-by-side comparison and select a winner.
    Accessible to procurement_officer, manager, and admin only.
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, rfq_pk, *args, **kwargs):
        user = request.user
        if user.role not in ["procurement_officer", "manager", "admin"]:
            raise PermissionDenied("Only procurement officers, managers, or admins can compare quotations.")

        from django.shortcuts import get_object_or_404
        rfq = get_object_or_404(RFQ, pk=rfq_pk)

        # Validate that only quotations belonging to this RFQ are returned
        quotations = (
            Quotation.objects.filter(rfq=rfq, status__in=["submitted", "under_review", "selected", "accepted", "rejected"])
            .select_related("rfq", "vendor")
            .order_by("total_price")
        )

        serializer = QuotationSerializer(quotations, many=True, context={"request": request})

        # Determine winner lock state
        winner = quotations.filter(status__in=["selected", "accepted"]).first()

        return Response({
            "rfq": {
                "id": rfq.id,
                "rfq_number": rfq.rfq_number,
                "title": rfq.title,
                "status": rfq.status,
                "category": rfq.category,
                "deadline": str(rfq.deadline) if rfq.deadline else None,
            },
            "quotations": serializer.data,
            "submitted_count": quotations.filter(status__in=["submitted", "under_review"]).count(),
            "winner_selected": winner is not None,
            "winner_quotation_id": winner.id if winner else None,
            "winner_vendor_name": winner.vendor.company_name if winner else None,
        })


class PurchaseOrderListCreateView(generics.ListCreateAPIView):
    serializer_class = PurchaseOrderSerializer
    permission_classes = [permissions.IsAuthenticated]
    pagination_class = QuotationPagination

    def get_queryset(self):
        user = self.request.user
        if user.role == "vendor":
            try:
                vendor = user.vendor_profile
            except Vendor.DoesNotExist:
                return PurchaseOrder.objects.none()
            # Vendors ONLY see POs assigned to them (excluding unapproved drafts / pending_approval)
            queryset = PurchaseOrder.objects.filter(vendor=vendor).exclude(status__in=["draft", "pending_approval"]).select_related("rfq", "vendor", "created_by", "approved_by")
        else:
            queryset = PurchaseOrder.objects.all().select_related("rfq", "vendor", "created_by", "approved_by")

        # Filters
        status = self.request.query_params.get("status")
        if status and status != "all":
            queryset = queryset.filter(status=status)

        rfq = self.request.query_params.get("rfq")
        if rfq:
            queryset = queryset.filter(rfq_id=rfq)

        vendor_param = self.request.query_params.get("vendor")
        if vendor_param:
            queryset = queryset.filter(vendor_id=vendor_param)

        search = self.request.query_params.get("search")
        if search:
            queryset = queryset.filter(
                db_models.Q(po_number__icontains=search) |
                db_models.Q(vendor__company_name__icontains=search) |
                db_models.Q(rfq__title__icontains=search) |
                db_models.Q(rfq__rfq_number__icontains=search) |
                db_models.Q(notes__icontains=search)
            )

        return queryset.order_by("-created_at")

    def perform_create(self, serializer):
        user = self.request.user
        if user.role not in ["procurement_officer", "admin"]:
            raise PermissionDenied("Only procurement officers or admins can generate Purchase Orders.")

        quotation_id = self.request.data.get("quotation") or self.request.data.get("quotation_id")
        rfq_id = self.request.data.get("rfq")
        
        # Verify quotation eligibility
        if quotation_id:
            try:
                quotation = Quotation.objects.get(pk=quotation_id)
            except (Quotation.DoesNotExist, ValueError):
                raise drf_serializers.ValidationError({"quotation": "Selected quotation does not exist."})

            if quotation.status not in ["selected", "accepted"]:
                raise drf_serializers.ValidationError({"quotation": f"Cannot generate Purchase Order for quotation with status '{quotation.status}'. Only selected winning quotations are eligible."})

            serializer.save(
                created_by=user,
                rfq=quotation.rfq,
                vendor=quotation.vendor,
                total_amount=quotation.total_price,
                status="pending_approval"
            )
        elif rfq_id:
            # Check if RFQ has an accepted winning quotation
            try:
                rfq = RFQ.objects.get(pk=rfq_id)
            except (RFQ.DoesNotExist, ValueError):
                raise drf_serializers.ValidationError({"rfq": "Selected RFQ does not exist."})

            selected_quotation = Quotation.objects.filter(rfq=rfq, status__in=["selected", "accepted"]).first()
            if not selected_quotation:
                raise drf_serializers.ValidationError({"rfq": "Purchase Order can only be generated for RFQs with a selected/winning quotation."})

            serializer.save(
                created_by=user,
                rfq=rfq,
                vendor=selected_quotation.vendor,
                total_amount=selected_quotation.total_price,
                status="pending_approval"
            )
        else:
            # Directly supplied vendor & total_amount
            vendor_id = self.request.data.get("vendor")
            if not vendor_id:
                raise drf_serializers.ValidationError({"detail": "Quotation or RFQ reference is required to generate a Purchase Order."})
            
            serializer.save(created_by=user, status="pending_approval")


class PurchaseOrderDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = PurchaseOrderSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if user.role == "vendor":
            try:
                vendor = user.vendor_profile
            except Vendor.DoesNotExist:
                return PurchaseOrder.objects.none()
            return PurchaseOrder.objects.filter(vendor=vendor).exclude(status__in=["draft", "pending_approval"]).select_related("rfq", "vendor", "created_by", "approved_by")
        else:
            return PurchaseOrder.objects.all().select_related("rfq", "vendor", "created_by", "approved_by")


class VendorAcceptPurchaseOrderView(generics.GenericAPIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk, *args, **kwargs):
        user = request.user
        if user.role != "vendor":
            raise PermissionDenied("Only vendors can accept Purchase Orders.")

        from django.shortcuts import get_object_or_404
        try:
            vendor = user.vendor_profile
        except Vendor.DoesNotExist:
            raise PermissionDenied("Vendor profile not found.")

        po = get_object_or_404(PurchaseOrder, pk=pk, vendor=vendor)

        if po.status != "approved":
            return Response(
                {"detail": f"Only approved Purchase Orders can be accepted. Current status: '{po.status}'."},
                status=400,
            )

        po.status = "accepted"
        po.delivery_status = "pending"
        po.save(update_fields=["status", "delivery_status", "updated_at"])

        return Response({
            "detail": f"Purchase Order {po.po_number} has been ACCEPTED by vendor.",
            "po": PurchaseOrderSerializer(po).data,
        }, status=200)


class VendorRejectPurchaseOrderView(generics.GenericAPIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk, *args, **kwargs):
        user = request.user
        if user.role != "vendor":
            raise PermissionDenied("Only vendors can reject Purchase Orders.")

        from django.shortcuts import get_object_or_404
        try:
            vendor = user.vendor_profile
        except Vendor.DoesNotExist:
            raise PermissionDenied("Vendor profile not found.")

        po = get_object_or_404(PurchaseOrder, pk=pk, vendor=vendor)

        if po.status != "approved":
            return Response(
                {"detail": f"Only approved Purchase Orders can be rejected. Current status: '{po.status}'."},
                status=400,
            )

        rejection_reason = request.data.get("rejection_reason", "").strip()
        po.status = "vendor_rejected"
        po.rejection_reason = rejection_reason
        po.save(update_fields=["status", "rejection_reason", "updated_at"])

        return Response({
            "detail": f"Purchase Order {po.po_number} has been REJECTED by vendor.",
            "po": PurchaseOrderSerializer(po).data,
        }, status=200)


class VendorUpdateDeliveryStatusView(generics.GenericAPIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk, *args, **kwargs):
        user = request.user
        if user.role != "vendor":
            raise PermissionDenied("Only vendors can update delivery status.")

        from django.shortcuts import get_object_or_404
        try:
            vendor = user.vendor_profile
        except Vendor.DoesNotExist:
            raise PermissionDenied("Vendor profile not found.")

        po = get_object_or_404(PurchaseOrder, pk=pk, vendor=vendor)

        if po.status != "accepted":
            return Response(
                {"detail": f"Delivery status can only be updated for accepted Purchase Orders. Current PO status: '{po.status}'."},
                status=400,
            )

        new_delivery_status = request.data.get("delivery_status")
        valid_statuses = ["pending", "shipped", "delivered"]
        if new_delivery_status not in valid_statuses:
            return Response(
                {"detail": f"Invalid delivery_status '{new_delivery_status}'. Allowed choices: {valid_statuses}."},
                status=400,
            )

        if po.delivery_status == "delivered" and new_delivery_status != "delivered":
            return Response(
                {"detail": "Cannot change delivery status once marked as delivered."},
                status=400,
            )

        # Enforce sequence: invoice must exist before marking as shipped
        if new_delivery_status == "shipped":
            has_invoice = Invoice.objects.filter(purchase_order=po).exclude(status="cancelled").exists()
            if not has_invoice:
                return Response(
                    {"detail": "An invoice must be generated before the order can be marked as Shipped. Please generate the invoice first."},
                    status=400,
                )

        # Enforce sequence: order must be shipped before marking as delivered
        if new_delivery_status == "delivered":
            if po.delivery_status != "shipped":
                return Response(
                    {"detail": "The order must be marked as Shipped before it can be marked as Delivered."},
                    status=400,
                )

        po.delivery_status = new_delivery_status
        po.save(update_fields=["delivery_status", "updated_at"])

        return Response({
            "detail": f"Purchase Order {po.po_number} delivery status updated to '{new_delivery_status}'.",
            "po": PurchaseOrderSerializer(po).data,
        }, status=200)


class ApprovePurchaseOrderView(generics.GenericAPIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk, *args, **kwargs):
        user = request.user
        if user.role not in ["manager", "admin"]:
            raise PermissionDenied("Only managers or admins can approve Purchase Orders.")

        from django.shortcuts import get_object_or_404
        from django.db import transaction
        from django.utils import timezone

        po = get_object_or_404(PurchaseOrder, pk=pk)

        with transaction.atomic():
            po.status = "approved"
            po.approved_by = user
            po.save(update_fields=["status", "approved_by", "updated_at"])

            if po.rfq:
                rfq = po.rfq
                rfq.status = "approved"
                rfq.save(update_fields=["status", "updated_at"])

                # Mark selected quotation for this vendor/RFQ as accepted
                winning_quote = Quotation.objects.filter(rfq=rfq, vendor=po.vendor).first()
                if not winning_quote:
                    winning_quote = Quotation.objects.filter(rfq=rfq, status="accepted").first()

                if winning_quote:
                    winning_quote.status = "accepted"
                    if not winning_quote.submitted_at:
                        winning_quote.submitted_at = timezone.now()
                    winning_quote.save(update_fields=["status", "submitted_at", "updated_at"])

                    # Mark all other quotations for this RFQ as rejected
                    Quotation.objects.filter(rfq=rfq).exclude(id=winning_quote.id).update(
                        status="rejected", updated_at=timezone.now()
                    )

        return Response({
            "detail": f"Purchase Order {po.po_number} has been APPROVED.",
            "po": PurchaseOrderSerializer(po).data
        }, status=200)


class RejectPurchaseOrderView(generics.GenericAPIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk, *args, **kwargs):
        user = request.user
        if user.role not in ["manager", "admin"]:
            raise PermissionDenied("Only managers or admins can reject Purchase Orders.")

        from django.shortcuts import get_object_or_404
        from django.db import transaction

        rejection_reason = request.data.get("rejection_reason", "").strip()
        if not rejection_reason:
            return Response(
                {"detail": "Rejection reason / remarks are required. Please explain why this PO is being rejected."},
                status=400,
            )

        po = get_object_or_404(PurchaseOrder, pk=pk)

        if po.status != "pending_approval":
            return Response(
                {"detail": f"Only Purchase Orders in 'Pending Approval' state can be rejected. Current status: {po.status}."},
                status=400,
            )

        with transaction.atomic():
            po.status = "rejected"
            po.approved_by = user
            po.rejection_reason = rejection_reason
            po.save(update_fields=["status", "approved_by", "rejection_reason", "updated_at"])

        return Response({
            "detail": f"Purchase Order {po.po_number} has been REJECTED. The Procurement Officer has been notified and can edit and resubmit.",
            "po": PurchaseOrderSerializer(po).data,
        }, status=200)


class ResubmitPurchaseOrderView(generics.GenericAPIView):
    permission_classes = [permissions.IsAuthenticated]

    def patch(self, request, pk, *args, **kwargs):
        user = request.user
        if user.role not in ["procurement_officer", "admin"]:
            raise PermissionDenied("Only Procurement Officers or admins can resubmit Purchase Orders.")

        from django.shortcuts import get_object_or_404

        po = get_object_or_404(PurchaseOrder, pk=pk)

        if po.status != "rejected":
            return Response(
                {"detail": f"Only rejected Purchase Orders can be resubmitted. Current status: {po.status}."},
                status=400,
            )

        if user.role == "procurement_officer" and po.created_by != user:
            raise PermissionDenied("You can only resubmit Purchase Orders you created.")

        notes = request.data.get("notes")
        total_amount = request.data.get("total_amount")

        update_fields = ["status", "rejection_reason", "updated_at"]
        po.status = "pending_approval"
        po.rejection_reason = ""

        if notes is not None:
            po.notes = notes
            update_fields.append("notes")

        if total_amount is not None:
            try:
                po.total_amount = total_amount
                update_fields.append("total_amount")
            except (ValueError, TypeError):
                return Response({"detail": "Invalid total_amount value."}, status=400)

        po.save(update_fields=update_fields)

        return Response({
            "detail": f"Purchase Order {po.po_number} has been resubmitted for Manager approval.",
            "po": PurchaseOrderSerializer(po).data,
        }, status=200)


# ── Invoice Module Endpoints ──────────────────────────────────────────────

class EligiblePOsForInvoiceView(generics.GenericAPIView):
    """
    Returns Purchase Orders eligible for Invoice generation by Vendor:
      - PO status == 'accepted'
      - Vendor owns the PO
      - No active (non-cancelled) invoice already exists for this PO
      NOTE: Invoice is generated before shipping in the new workflow sequence.
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, *args, **kwargs):
        user = request.user
        if user.role == "vendor":
            try:
                vendor = user.vendor_profile
            except Vendor.DoesNotExist:
                return Response([])
            qs = PurchaseOrder.objects.filter(vendor=vendor, status="accepted")
        else:
            qs = PurchaseOrder.objects.filter(status="accepted")

        # Exclude POs that already have active (non-cancelled) invoices
        active_invoiced_po_ids = Invoice.objects.exclude(status="cancelled").values_list("purchase_order_id", flat=True)
        qs = qs.exclude(id__in=active_invoiced_po_ids).select_related("rfq", "vendor", "created_by")

        data = PurchaseOrderSerializer(qs, many=True).data
        return Response(data)


class InvoiceListCreateView(generics.ListCreateAPIView):
    serializer_class = InvoiceSerializer
    permission_classes = [permissions.IsAuthenticated]
    pagination_class = QuotationPagination

    def get_queryset(self):
        user = self.request.user
        if user.role == "vendor":
            try:
                vendor = user.vendor_profile
            except Vendor.DoesNotExist:
                return Invoice.objects.none()
            queryset = Invoice.objects.filter(vendor=vendor).select_related("purchase_order", "vendor")
        else:
            queryset = Invoice.objects.all().select_related("purchase_order", "vendor")

        status = self.request.query_params.get("status")
        if status and status != "all":
            if status in ["pending", "submitted", "pending_payment"]:
                queryset = queryset.filter(status__in=["pending", "submitted", "pending_payment"])
            else:
                queryset = queryset.filter(status=status)

        search = self.request.query_params.get("search")
        if search:
            queryset = queryset.filter(
                db_models.Q(invoice_number__icontains=search) |
                db_models.Q(purchase_order__po_number__icontains=search) |
                db_models.Q(vendor__company_name__icontains=search) |
                db_models.Q(notes__icontains=search)
            )

        return queryset.order_by("-created_at")

    def perform_create(self, serializer):
        user = self.request.user
        if user.role == "vendor":
            try:
                vendor = user.vendor_profile
            except Vendor.DoesNotExist:
                raise drf_serializers.ValidationError({"detail": "Vendor profile not found."})
            po = serializer.validated_data.get("purchase_order")
            if po and po.vendor != vendor:
                raise PermissionDenied("You can only generate invoices for Purchase Orders assigned to you.")
        else:
            po = serializer.validated_data.get("purchase_order")
            vendor = po.vendor if po else None

        po = serializer.validated_data.get("purchase_order")
        amount = serializer.validated_data.get("amount") or (po.total_amount if po else 0)

        initial_status = "submitted" if user.role == "vendor" else "pending"

        serializer.save(
            vendor=vendor,
            amount=amount,
            status=initial_status
        )


class InvoiceDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = InvoiceSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if user.role == "vendor":
            try:
                vendor = user.vendor_profile
            except Vendor.DoesNotExist:
                return Invoice.objects.none()
            return Invoice.objects.filter(vendor=vendor).select_related("purchase_order", "vendor")
        else:
            return Invoice.objects.all().select_related("purchase_order", "vendor")


class VerifyInvoiceView(generics.GenericAPIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk, *args, **kwargs):
        user = request.user
        if user.role not in ["procurement_officer", "manager", "admin"]:
            raise PermissionDenied("Only procurement officers, managers, or admins can verify invoices.")

        from django.shortcuts import get_object_or_404
        invoice = get_object_or_404(Invoice, pk=pk)

        invoice.status = "verified"
        invoice.save(update_fields=["status", "updated_at"])

        return Response({
            "detail": f"Invoice {invoice.invoice_number} has been VERIFIED.",
            "invoice": InvoiceSerializer(invoice).data
        }, status=200)


class PayInvoiceView(generics.GenericAPIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk, *args, **kwargs):
        user = request.user
        if user.role not in ["procurement_officer", "manager", "admin"]:
            raise PermissionDenied("Only procurement officers, managers, or admins can mark invoices as paid.")

        from django.shortcuts import get_object_or_404
        from django.utils import timezone

        invoice = get_object_or_404(Invoice, pk=pk)

        # Allow payment for pending_payment, verified, or partially_paid invoices
        payable_statuses = ["pending_payment", "verified", "partially_paid", "submitted", "pending"]
        if invoice.status == "paid":
            return Response(
                {"detail": "Invoice is already marked as paid."},
                status=400,
            )
        if invoice.status not in payable_statuses:
            return Response(
                {"detail": f"Invoice cannot be marked as paid from status '{invoice.status}'. It must be in: {', '.join(payable_statuses)}."},
                status=400,
            )

        now = timezone.now()
        payment_date_str = now.date().isoformat()

        # Create a Payment record so the payment trail is tracked
        Payment.objects.create(
            invoice=invoice,
            amount=invoice.amount,
            payment_date=now.date(),
            payment_method=request.data.get("payment_method", "bank_transfer"),
            transaction_id=request.data.get("transaction_id", ""),
            remarks=request.data.get("remarks", f"Marked as paid by {user.username}"),
            created_by=user,
            status="completed",
        )
        # Payment.save() auto-updates invoice.status to "paid" and closes the PO.
        # But we also set payment_date on the invoice directly for quick retrieval.
        invoice.refresh_from_db()
        invoice.payment_date = now
        invoice.save(update_fields=["payment_date", "updated_at"])

        # Ensure the PO is set to "closed"
        if invoice.purchase_order:
            po = invoice.purchase_order
            if po.status not in ["closed", "cancelled"]:
                po.status = "closed"
                po.save(update_fields=["status", "updated_at"])

        return Response({
            "detail": f"Invoice {invoice.invoice_number} has been marked as PAID. Payment recorded and Purchase Order closed.",
            "invoice": InvoiceSerializer(invoice).data,
            "payment_date": payment_date_str,
        }, status=200)


class InvoiceStatsView(generics.GenericAPIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, *args, **kwargs):
        user = request.user
        if user.role == "vendor":
            try:
                vendor = user.vendor_profile
            except Vendor.DoesNotExist:
                return Response({"totalCount": 0, "pendingCount": 0, "verifiedCount": 0, "paidCount": 0, "totalAmount": 0})
            qs = Invoice.objects.filter(vendor=vendor)
        else:
            qs = Invoice.objects.all()

        total_count = qs.count()
        pending_count = qs.filter(status__in=["submitted", "pending", "pending_payment", "draft"]).count()
        verified_count = qs.filter(status="verified").count()
        paid_count = qs.filter(status="paid").count()
        total_amount = sum(inv.amount for inv in qs.exclude(status="cancelled"))

        return Response({
            "totalCount": total_count,
            "pendingCount": pending_count,
            "verifiedCount": verified_count,
            "paidCount": paid_count,
            "totalAmount": float(total_amount),
        })


# ── Payment Module Endpoints ──────────────────────────────────────────────

class PaymentListCreateView(generics.ListCreateAPIView):
    serializer_class = PaymentSerializer
    permission_classes = [permissions.IsAuthenticated]
    pagination_class = QuotationPagination

    def get_queryset(self):
        user = self.request.user
        if user.role == "vendor":
            try:
                vendor = user.vendor_profile
            except Vendor.DoesNotExist:
                return Payment.objects.none()
            queryset = Payment.objects.filter(invoice__vendor=vendor).select_related("invoice", "invoice__vendor", "invoice__purchase_order")
        else:
            queryset = Payment.objects.all().select_related("invoice", "invoice__vendor", "invoice__purchase_order")

        status = self.request.query_params.get("status")
        if status and status != "all":
            queryset = queryset.filter(status=status)

        payment_method = self.request.query_params.get("payment_method")
        if payment_method and payment_method != "all":
            queryset = queryset.filter(payment_method=payment_method)

        search = self.request.query_params.get("search")
        if search:
            queryset = queryset.filter(
                db_models.Q(payment_number__icontains=search) |
                db_models.Q(invoice__invoice_number__icontains=search) |
                db_models.Q(invoice__vendor__company_name__icontains=search) |
                db_models.Q(transaction_id__icontains=search) |
                db_models.Q(remarks__icontains=search)
            )

        return queryset.order_by("-created_at")

    def perform_create(self, serializer):
        user = self.request.user
        if user.role not in ["procurement_officer", "admin", "manager"]:
            raise PermissionDenied("Only Procurement Officers or Admins can record payments.")
        serializer.save(created_by=user, status="completed")


class PaymentDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = PaymentSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if user.role == "vendor":
            try:
                vendor = user.vendor_profile
            except Vendor.DoesNotExist:
                return Payment.objects.none()
            return Payment.objects.filter(invoice__vendor=vendor).select_related("invoice", "invoice__vendor")
        else:
            return Payment.objects.all().select_related("invoice", "invoice__vendor")


class PaymentStatsView(generics.GenericAPIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, *args, **kwargs):
        user = request.user
        if user.role == "vendor":
            try:
                vendor = user.vendor_profile
            except Vendor.DoesNotExist:
                return Response({
                    "totalPayments": 0,
                    "totalAmountPaid": 0,
                    "completedCount": 0,
                    "partiallyPaidInvoicesCount": 0,
                    "paidInvoicesCount": 0,
                })
            payment_qs = Payment.objects.filter(invoice__vendor=vendor)
            invoice_qs = Invoice.objects.filter(vendor=vendor)
        else:
            payment_qs = Payment.objects.all()
            invoice_qs = Invoice.objects.all()

        total_payments = payment_qs.count()
        completed_payments = payment_qs.filter(status="completed")
        completed_count = completed_payments.count()
        total_amount_paid = sum(p.amount for p in completed_payments)

        partially_paid_invoices_count = invoice_qs.filter(status="partially_paid").count()
        paid_invoices_count = invoice_qs.filter(status="paid").count()

        return Response({
            "totalPayments": total_payments,
            "totalAmountPaid": float(total_amount_paid),
            "completedCount": completed_count,
            "partiallyPaidInvoicesCount": partially_paid_invoices_count,
            "paidInvoicesCount": paid_invoices_count,
        })


# ── Reports & Analytics Endpoints (Pandas Engine) ───────────────────────────

from .reports import (
    generate_analytics_summary,
    get_vendor_performance_df,
    get_rfq_report_df,
    get_quotation_report_df,
    get_po_report_df,
    get_invoice_report_df,
    get_payment_report_df,
    get_monthly_spending_df,
    get_top_vendors_df,
    export_report_to_response,
)

class ReportsAnalyticsView(generics.GenericAPIView):
    """
    Returns aggregated JSON summary calculated using Pandas DataFrames for dashboard charts.
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, *args, **kwargs):
        summary = generate_analytics_summary()
        return Response(summary)


class ReportsDataView(generics.GenericAPIView):
    """
    Returns tabular data for specific report type calculated via Pandas.
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, *args, **kwargs):
        report_type = request.query_params.get("type", "vendor-performance")
        
        generators = {
            'vendor-performance': get_vendor_performance_df,
            'rfq': get_rfq_report_df,
            'quotation': get_quotation_report_df,
            'purchase-order': get_po_report_df,
            'invoice': get_invoice_report_df,
            'payment': get_payment_report_df,
            'monthly-spending': get_monthly_spending_df,
            'top-vendors': get_top_vendors_df,
        }

        func = generators.get(report_type, get_vendor_performance_df)
        df = func()

        rows = df.to_dict(orient='records')
        return Response({
            "report_type": report_type,
            "total_records": len(rows),
            "columns": list(df.columns),
            "rows": rows,
        })


from rest_framework.renderers import BaseRenderer

class BinaryFileRenderer(BaseRenderer):
    media_type = '*/*'
    format = '*/*'

    def render(self, data, accepted_media_type=None, renderer_context=None):
        return data


class ReportsExportView(APIView):
    """
    Exports Pandas report data as downloadable Excel (.xlsx) or CSV (.csv).
    """
    permission_classes = [permissions.IsAuthenticated]
    renderer_classes = [BinaryFileRenderer]

    def perform_content_negotiation(self, request, force=False):
        return (BinaryFileRenderer(), BinaryFileRenderer.media_type)

    def get(self, request, *args, **kwargs):
        report_type = request.query_params.get("type", "vendor-performance")
        file_format = request.query_params.get("format", request.query_params.get("file_format", "excel")).lower()

        return export_report_to_response(report_type=report_type, file_format=file_format)
