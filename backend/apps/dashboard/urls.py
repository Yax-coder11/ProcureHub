from django.urls import path

from .views import (
    DashboardActivityView,
    DashboardStatsView,
    DashboardView,
    RFQViewSet,
    RFQQuotationComparisonView,
    VendorQuotationListCreateView,
    VendorQuotationDetailView,
    VendorQuotationStatsView,
    SelectWinningQuotationView,
    PurchaseOrderListCreateView,
    PurchaseOrderDetailView,
    ApprovePurchaseOrderView,
    RejectPurchaseOrderView,
    ResubmitPurchaseOrderView,
    VendorAcceptPurchaseOrderView,
    VendorRejectPurchaseOrderView,
    VendorUpdateDeliveryStatusView,
    EligiblePOsForInvoiceView,
    InvoiceListCreateView,
    InvoiceDetailView,
    VerifyInvoiceView,
    PayInvoiceView,
    InvoiceStatsView,
    PaymentListCreateView,
    PaymentDetailView,
    PaymentStatsView,
    ReportsAnalyticsView,
    ReportsDataView,
    ReportsExportView,
)

urlpatterns = [
    # ── Unified unified dashboard ─────────────────────────────────────────
    path("", DashboardView.as_view(), name="dashboard"),

    # ── Legacy endpoints ──────────────────────────────────────────────────
    path("stats/", DashboardStatsView.as_view(), name="dashboard-stats"),
    path("activity/", DashboardActivityView.as_view(), name="dashboard-activity"),

    # ── RFQ Sourcing module ───────────────────────────────────────────────
    path("rfqs/", RFQViewSet.as_view({"get": "list", "post": "create"}), name="rfq-list"),
    path("rfqs/active-vendors/", RFQViewSet.as_view({"get": "active_vendors"}), name="rfq-active-vendors"),
    path("rfqs/<int:pk>/", RFQViewSet.as_view({"get": "retrieve", "put": "update", "patch": "partial_update", "delete": "destroy"}), name="rfq-detail"),
    path("rfqs/<int:rfq_pk>/compare-quotations/", RFQQuotationComparisonView.as_view(), name="rfq-compare-quotations"),

    # ── Quotation module ──────────────────────────────────────────────────
    path("quotations/stats/", VendorQuotationStatsView.as_view(), name="vendor-quotation-stats"),
    path("quotations/", VendorQuotationListCreateView.as_view(), name="vendor-quotation-list"),
    path("quotations/<int:pk>/", VendorQuotationDetailView.as_view(), name="vendor-quotation-detail"),
    path("quotations/<int:pk>/select-winner/", SelectWinningQuotationView.as_view(), name="select-winning-quotation"),

    # ── Purchase Order module ─────────────────────────────────────────────
    path("purchase-orders/", PurchaseOrderListCreateView.as_view(), name="po-list"),
    path("purchase-orders/<int:pk>/", PurchaseOrderDetailView.as_view(), name="po-detail"),
    path("purchase-orders/<int:pk>/approve/", ApprovePurchaseOrderView.as_view(), name="po-approve"),
    path("purchase-orders/<int:pk>/reject/", RejectPurchaseOrderView.as_view(), name="po-reject"),
    path("purchase-orders/<int:pk>/resubmit/", ResubmitPurchaseOrderView.as_view(), name="po-resubmit"),
    path("purchase-orders/<int:pk>/vendor-accept/", VendorAcceptPurchaseOrderView.as_view(), name="po-vendor-accept"),
    path("purchase-orders/<int:pk>/vendor-reject/", VendorRejectPurchaseOrderView.as_view(), name="po-vendor-reject"),
    path("purchase-orders/<int:pk>/delivery-status/", VendorUpdateDeliveryStatusView.as_view(), name="po-delivery-status"),

    # ── Invoice module ────────────────────────────────────────────────────
    path("invoices/stats/", InvoiceStatsView.as_view(), name="invoice-stats"),
    path("invoices/eligible-pos/", EligiblePOsForInvoiceView.as_view(), name="invoice-eligible-pos"),
    path("invoices/", InvoiceListCreateView.as_view(), name="invoice-list"),
    path("invoices/<int:pk>/", InvoiceDetailView.as_view(), name="invoice-detail"),
    path("invoices/<int:pk>/verify/", VerifyInvoiceView.as_view(), name="invoice-verify"),
    path("invoices/<int:pk>/pay/", PayInvoiceView.as_view(), name="invoice-pay"),

    # ── Payment module ────────────────────────────────────────────────────
    path("payments/stats/", PaymentStatsView.as_view(), name="payment-stats"),
    path("payments/", PaymentListCreateView.as_view(), name="payment-list"),
    path("payments/<int:pk>/", PaymentDetailView.as_view(), name="payment-detail"),

    # ── Reports & Analytics module (Pandas Engine) ────────────────────────
    path("reports/analytics/", ReportsAnalyticsView.as_view(), name="reports-analytics"),
    path("reports/data/", ReportsDataView.as_view(), name="reports-data"),
    path("reports/export/", ReportsExportView.as_view(), name="reports-export"),
]
