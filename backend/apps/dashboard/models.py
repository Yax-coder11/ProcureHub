from django.conf import settings
from django.db import models


class Vendor(models.Model):
    """
    Represents a registered vendor in the system.
    Linked to a User with role='vendor'.
    """

    STATUS_CHOICES = [
        ("active", "Active"),
        ("inactive", "Inactive"),
        ("pending", "Pending Approval"),
        ("rejected", "Rejected"),
    ]

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="vendor_profile",
        limit_choices_to={"role": "vendor"},
    )
    company_name = models.CharField(max_length=255)
    contact_email = models.EmailField()
    contact_phone = models.CharField(max_length=32, blank=True)
    address = models.TextField(blank=True)
    status = models.CharField(max_length=16, choices=STATUS_CHOICES, default="pending")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "Vendor"
        verbose_name_plural = "Vendors"
        ordering = ["-created_at"]

    def __str__(self):
        return self.company_name


class RFQ(models.Model):
    """
    Request for Quotation. Created by Procurement Officers.
    Assigned to Vendors who submit quotations.
    """

    STATUS_CHOICES = [
        ("open", "Open"),
        ("assigned", "Assigned"),
        ("quoted", "Quoted"),
        ("comparison_pending", "Comparison Pending"),
        ("approved", "Approved"),
        ("rejected", "Rejected"),
        ("closed", "Closed"),
    ]

    rfq_number = models.CharField(max_length=64, unique=True, null=True, blank=True)
    title = models.CharField(max_length=255)
    description = models.TextField(blank=True)
    category = models.CharField(max_length=100, default="IT Services")
    priority = models.CharField(max_length=16, choices=[("low", "Low"), ("medium", "Medium"), ("high", "High")], default="medium")
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="created_rfqs",
        limit_choices_to={"role": "procurement_officer"},
    )
    assigned_vendors = models.ManyToManyField(
        Vendor,
        blank=True,
        related_name="assigned_rfqs",
    )
    status = models.CharField(max_length=32, choices=STATUS_CHOICES, default="open")
    assigned_date = models.DateField(null=True, blank=True)
    deadline = models.DateField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "RFQ"
        verbose_name_plural = "RFQs"
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.rfq_number or 'RFQ'} – {self.title} ({self.status})"

    def save(self, *args, **kwargs):
        if not self.rfq_number:
            last = RFQ.objects.filter(rfq_number__startswith="RFQ-2026-").order_by("-rfq_number").first()
            if last:
                try:
                    seq = int(last.rfq_number.split("-")[-1]) + 1
                except ValueError:
                    seq = 1
            else:
                seq = 1
            self.rfq_number = f"RFQ-2026-{seq:04d}"
        super().save(*args, **kwargs)

    def advance_status(self):
        """Automatically progress status through the workflow."""
        workflow = {
            "open": "assigned",
            "assigned": "quoted",
            "quoted": "comparison_pending",
            "comparison_pending": "approved",
        }
        next_status = workflow.get(self.status)
        if next_status:
            self.status = next_status
            self.save(update_fields=["status", "updated_at"])


class Quotation(models.Model):
    """
    Submitted by a Vendor in response to an RFQ.
    """

    STATUS_CHOICES = [
        ("draft", "Draft"),
        ("submitted", "Submitted"),
        ("under_review", "Under Review"),
        ("accepted", "Accepted"),
        ("selected", "Selected"),
        ("rejected", "Rejected"),
    ]

    rfq = models.ForeignKey(RFQ, on_delete=models.CASCADE, related_name="quotations")
    vendor = models.ForeignKey(Vendor, on_delete=models.CASCADE, related_name="quotations")
    unit_price = models.DecimalField(max_digits=14, decimal_places=2)
    quantity = models.IntegerField(default=1)
    total_price = models.DecimalField(max_digits=14, decimal_places=2)
    delivery_time = models.CharField(max_length=100, blank=True, null=True)
    warranty = models.CharField(max_length=100, blank=True, null=True)
    valid_until = models.DateField(null=True, blank=True)
    pdf_attachment = models.FileField(upload_to="quotation_pdfs/", null=True, blank=True)
    notes = models.TextField(blank=True)
    status = models.CharField(max_length=16, choices=STATUS_CHOICES, default="draft")
    submitted_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "Quotation"
        verbose_name_plural = "Quotations"
        ordering = ["-created_at"]
        constraints = [
            models.UniqueConstraint(fields=["rfq", "vendor"], name="unique_quotation_per_rfq_vendor")
        ]

    def __str__(self):
        return f"Quotation by {self.vendor} for {self.rfq}"

    def save(self, *args, **kwargs):
        if self.unit_price is not None and self.quantity is not None:
            self.total_price = self.unit_price * self.quantity
        if self.status == "submitted" and not self.submitted_at:
            from django.utils import timezone
            self.submitted_at = timezone.now()
        super().save(*args, **kwargs)


class PurchaseOrder(models.Model):
    """
    Purchase Order raised after an approved RFQ/Quotation.
    Requires Manager approval.
    """

    STATUS_CHOICES = [
        ("draft", "Draft"),
        ("pending_approval", "Pending Approval"),
        ("approved", "Approved"),
        ("rejected", "Rejected"),
        ("accepted", "Accepted"),
        ("vendor_rejected", "Vendor Rejected"),
        ("fulfilled", "Fulfilled"),
        ("closed", "Closed"),
        ("cancelled", "Cancelled"),
    ]

    DELIVERY_STATUS_CHOICES = [
        ("pending", "Pending"),
        ("shipped", "Shipped"),
        ("delivered", "Delivered"),
    ]

    rfq = models.ForeignKey(
        RFQ,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="purchase_orders",
    )
    vendor = models.ForeignKey(Vendor, on_delete=models.CASCADE, related_name="purchase_orders")
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="created_purchase_orders",
    )
    approved_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="approved_purchase_orders",
        limit_choices_to={"role": "manager"},
    )
    po_number = models.CharField(max_length=64, unique=True)
    total_amount = models.DecimalField(max_digits=14, decimal_places=2)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="draft")
    delivery_status = models.CharField(max_length=20, choices=DELIVERY_STATUS_CHOICES, default="pending")
    notes = models.TextField(blank=True)
    rejection_reason = models.TextField(blank=True, help_text="Manager remarks when rejecting this PO")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "Purchase Order"
        verbose_name_plural = "Purchase Orders"
        ordering = ["-created_at"]

    def __str__(self):
        return f"PO #{self.po_number} ({self.status})"

    def save(self, *args, **kwargs):
        if not self.po_number:
            last = PurchaseOrder.objects.filter(po_number__startswith="PO-2026-").order_by("-id").first()
            if last and last.po_number and "-" in last.po_number:
                try:
                    seq = int(last.po_number.split("-")[-1]) + 1
                except ValueError:
                    seq = PurchaseOrder.objects.count() + 1
            else:
                seq = PurchaseOrder.objects.count() + 1
            self.po_number = f"PO-2026-{seq:04d}"
        super().save(*args, **kwargs)

    def advance_status(self):
        """Automatically progress status through the workflow."""
        workflow = {
            "draft": "pending_approval",
            "pending_approval": "approved",
            "approved": "accepted",
            "accepted": "fulfilled",
        }
        next_status = workflow.get(self.status)
        if next_status:
            self.status = next_status
            self.save(update_fields=["status", "updated_at"])


class Invoice(models.Model):
    """
    Invoice raised against a Purchase Order.
    """

    STATUS_CHOICES = [
        ("draft", "Draft"),
        ("submitted", "Submitted"),
        ("pending", "Pending"),
        ("pending_payment", "Pending Payment"),
        ("verified", "Verified"),
        ("partially_paid", "Partially Paid"),
        ("paid", "Paid"),
        ("overdue", "Overdue"),
        ("cancelled", "Cancelled"),
    ]

    purchase_order = models.ForeignKey(
        PurchaseOrder,
        on_delete=models.CASCADE,
        related_name="invoices",
    )
    vendor = models.ForeignKey(Vendor, on_delete=models.CASCADE, related_name="invoices")
    invoice_number = models.CharField(max_length=64, unique=True, blank=True)
    amount = models.DecimalField(max_digits=14, decimal_places=2)
    due_date = models.DateField(null=True, blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="submitted")
    notes = models.TextField(blank=True)
    attachment = models.FileField(upload_to="invoice_attachments/", null=True, blank=True)
    payment_date = models.DateTimeField(null=True, blank=True, help_text="Timestamp when this invoice was marked as paid")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "Invoice"
        verbose_name_plural = "Invoices"
        ordering = ["-created_at"]

    def __str__(self):
        return f"Invoice #{self.invoice_number} ({self.status})"

    def save(self, *args, **kwargs):
        if not self.invoice_number:
            last = Invoice.objects.filter(invoice_number__startswith="INV-2026-").order_by("-id").first()
            if last and last.invoice_number and "-" in last.invoice_number:
                try:
                    seq = int(last.invoice_number.split("-")[-1]) + 1
                except ValueError:
                    seq = Invoice.objects.count() + 1
            else:
                seq = Invoice.objects.count() + 1
            self.invoice_number = f"INV-2026-{seq:04d}"
        super().save(*args, **kwargs)


class Payment(models.Model):
    """
    Payment recorded against a Verified Invoice.
    """

    METHOD_CHOICES = [
        ("bank_transfer", "Bank Transfer"),
        ("cheque", "Cheque"),
        ("upi", "UPI"),
        ("credit_card", "Credit Card"),
        ("cash", "Cash"),
        ("other", "Other"),
    ]

    STATUS_CHOICES = [
        ("pending", "Pending"),
        ("completed", "Completed"),
        ("failed", "Failed"),
        ("cancelled", "Cancelled"),
    ]

    invoice = models.ForeignKey(
        Invoice,
        on_delete=models.CASCADE,
        related_name="payments",
    )
    payment_number = models.CharField(max_length=64, unique=True, blank=True)
    amount = models.DecimalField(max_digits=14, decimal_places=2)
    payment_date = models.DateField()
    payment_method = models.CharField(max_length=30, choices=METHOD_CHOICES, default="bank_transfer")
    transaction_id = models.CharField(max_length=128, blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="completed")
    remarks = models.TextField(blank=True)
    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name="recorded_payments")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "Payment"
        verbose_name_plural = "Payments"
        ordering = ["-created_at"]

    def __str__(self):
        return f"Payment #{self.payment_number} - ₹{self.amount} ({self.status})"

    def save(self, *args, **kwargs):
        if not self.payment_number:
            last = Payment.objects.filter(payment_number__startswith="PAY-2026-").order_by("-id").first()
            if last and last.payment_number and "-" in last.payment_number:
                try:
                    seq = int(last.payment_number.split("-")[-1]) + 1
                except ValueError:
                    seq = Payment.objects.count() + 1
            else:
                seq = Payment.objects.count() + 1
            self.payment_number = f"PAY-2026-{seq:04d}"

        super().save(*args, **kwargs)

        # Automatically update linked invoice status based on total valid payments
        if self.invoice:
            valid_payments = self.invoice.payments.exclude(status="cancelled")
            total_paid = sum(p.amount for p in valid_payments)
            if total_paid >= self.invoice.amount:
                new_status = "paid"
            elif total_paid > 0:
                new_status = "partially_paid"
            else:
                new_status = "verified"

            if self.invoice.status != new_status:
                self.invoice.status = new_status
                self.invoice.save(update_fields=["status", "updated_at"])

            if new_status == "paid" and self.invoice.purchase_order:
                po = self.invoice.purchase_order
                if po.status != "closed":
                    po.status = "closed"
                    po.save(update_fields=["status", "updated_at"])
