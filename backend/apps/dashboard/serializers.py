from rest_framework import serializers
from datetime import date

from .models import Invoice, Payment, PurchaseOrder, Quotation, RFQ, Vendor

def validate_not_past_date(selected_date, field_name, instance=None):
    """
    Validates that the selected date is today or in the future.
    Allows existing historical date values to remain unchanged on update.
    """
    if selected_date is None:
        return
        
    today = date.today()
    if selected_date < today:
        if instance:
            original_value = getattr(instance, field_name, None)
            if original_value == selected_date:
                return
        raise serializers.ValidationError("Date cannot be in the past.")


class VendorSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source="user.username", read_only=True)

    class Meta:
        model = Vendor
        fields = ("id", "company_name", "contact_email", "status", "created_at", "username")


class RFQSerializer(serializers.ModelSerializer):
    created_by_username = serializers.CharField(source="created_by.username", read_only=True)
    assigned_vendors = serializers.PrimaryKeyRelatedField(
        many=True, queryset=Vendor.objects.all(), required=False
    )
    assigned_vendors_details = VendorSerializer(
        source="assigned_vendors", many=True, read_only=True
    )
    vendor_name = serializers.SerializerMethodField()
    my_quotation_status = serializers.SerializerMethodField()

    class Meta:
        model = RFQ
        fields = (
            "id",
            "rfq_number",
            "title",
            "description",
            "category",
            "priority",
            "assigned_date",
            "deadline",
            "status",
            "created_by_username",
            "vendor_name",
            "my_quotation_status",
            "assigned_vendors",
            "assigned_vendors_details",
            "created_at",
        )

    def get_vendor_name(self, obj):
        return ", ".join([v.company_name for v in obj.assigned_vendors.all()])

    def get_my_quotation_status(self, obj):
        request = self.context.get("request")
        if not request or not getattr(request.user, "is_authenticated", False):
            return None
        if getattr(request.user, "role", None) != "vendor":
            return None
        try:
            vendor = request.user.vendor_profile
        except Vendor.DoesNotExist:
            return None

        quotation = (
            obj.quotations.filter(vendor=vendor)
            .order_by("-created_at")
            .first()
        )
        return quotation.status if quotation else None

    def validate_deadline(self, value):
        validate_not_past_date(value, "deadline", self.instance)
        return value

    def create(self, validated_data):
        assigned_vendors = validated_data.pop("assigned_vendors", [])
        rfq = RFQ.objects.create(**validated_data)
        if assigned_vendors:
            rfq.assigned_vendors.set(assigned_vendors)
            if rfq.status == "open":
                rfq.status = "assigned"
            from django.utils import timezone
            rfq.assigned_date = timezone.localdate()
            rfq.save()
        return rfq

    def update(self, instance, validated_data):
        assigned_vendors = validated_data.pop("assigned_vendors", None)
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        
        if assigned_vendors is not None:
            instance.assigned_vendors.set(assigned_vendors)
            if assigned_vendors:
                if instance.status == "open":
                    instance.status = "assigned"
                if not instance.assigned_date:
                    from django.utils import timezone
                    instance.assigned_date = timezone.localdate()
            else:
                instance.assigned_date = None
                if instance.status == "assigned":
                    instance.status = "open"

        instance.save()
        return instance


class QuotationSerializer(serializers.ModelSerializer):
    rfq_title = serializers.CharField(source="rfq.title", read_only=True)
    rfq_number = serializers.CharField(source="rfq.rfq_number", read_only=True)
    vendor_name = serializers.CharField(source="vendor.company_name", read_only=True)
    vendor_username = serializers.CharField(source="vendor.user.username", read_only=True)

    class Meta:
        model = Quotation
        fields = (
            "id",
            "rfq",
            "rfq_title",
            "rfq_number",
            "vendor_name",
            "vendor_username",
            "unit_price",
            "quantity",
            "total_price",
            "delivery_time",
            "warranty",
            "valid_until",
            "pdf_attachment",
            "notes",
            "status",
            "submitted_at",
            "created_at",
        )
        read_only_fields = ("total_price", "submitted_at", "created_at")

    def validate_unit_price(self, value):
        if value is None or value <= 0:
            raise serializers.ValidationError("Unit price must be greater than 0.")
        return value

    def validate_quantity(self, value):
        if value is None or value <= 0:
            raise serializers.ValidationError("Quantity must be at least 1.")
        return value

    def validate_valid_until(self, value):
        validate_not_past_date(value, "valid_until", self.instance)
        return value

    def validate(self, attrs):
        rfq = attrs.get("rfq", getattr(self.instance, "rfq", None))
        vendor = attrs.get("vendor", getattr(self.instance, "vendor", None))
        if rfq and vendor:
            existing = Quotation.objects.filter(rfq=rfq, vendor=vendor)
            if self.instance:
                existing = existing.exclude(pk=self.instance.pk)
            if existing.exists():
                raise serializers.ValidationError({"detail": "You have already submitted a quotation for this RFQ."})
        return attrs


class PurchaseOrderSerializer(serializers.ModelSerializer):
    rfq_number = serializers.CharField(source="rfq.rfq_number", read_only=True)
    rfq_title = serializers.CharField(source="rfq.title", read_only=True)
    vendor_name = serializers.CharField(source="vendor.company_name", read_only=True)
    created_by_username = serializers.CharField(source="created_by.username", read_only=True)
    approved_by_username = serializers.CharField(source="approved_by.username", read_only=True)
    has_invoice = serializers.SerializerMethodField()

    class Meta:
        model = PurchaseOrder
        fields = (
            "id",
            "po_number",
            "rfq",
            "rfq_number",
            "rfq_title",
            "vendor",
            "vendor_name",
            "total_amount",
            "status",
            "delivery_status",
            "has_invoice",
            "notes",
            "rejection_reason",
            "created_by_username",
            "approved_by_username",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("po_number", "created_by_username", "approved_by_username", "created_at", "updated_at")
        extra_kwargs = {
            "vendor": {"required": False, "allow_null": True},
            "total_amount": {"required": False, "allow_null": True},
            "rejection_reason": {"required": False, "allow_blank": True},
        }

    def get_has_invoice(self, obj):
        """Returns True if a non-cancelled invoice exists for this PO."""
        return Invoice.objects.filter(purchase_order=obj).exclude(status="cancelled").exists()


class InvoiceSerializer(serializers.ModelSerializer):
    vendor_name = serializers.CharField(source="vendor.company_name", read_only=True)
    purchase_order_number = serializers.CharField(source="purchase_order.po_number", read_only=True)
    rfq_title = serializers.CharField(source="purchase_order.rfq.title", read_only=True)
    created_by_username = serializers.CharField(source="purchase_order.created_by.username", read_only=True)

    class Meta:
        model = Invoice
        fields = (
            "id",
            "invoice_number",
            "purchase_order",
            "purchase_order_number",
            "rfq_title",
            "created_by_username",
            "vendor",
            "vendor_name",
            "amount",
            "status",
            "due_date",
            "payment_date",
            "notes",
            "attachment",
            "created_at",
            "updated_at",
        )
        read_only_fields = (
            "id",
            "invoice_number",
            "vendor",
            "vendor_name",
            "purchase_order_number",
            "rfq_title",
            "created_by_username",
            "payment_date",
            "created_at",
            "updated_at",
        )

    def validate_purchase_order(self, value):
        if not value:
            raise serializers.ValidationError("Purchase Order reference is required.")

        if value.status != "accepted":
            raise serializers.ValidationError(
                f"Invoices can only be created after the Purchase Order is accepted by the vendor. (Current PO status is '{value.status}')"
            )

        # Invoices must be generated before shipping — no delivery_status gate here.
        # The delivery_status gate has been moved to the shipping step.

        # Prevent duplicate invoices for the same PO
        request = self.context.get("request")
        if request and request.method == "POST":
            if Invoice.objects.filter(purchase_order=value).exclude(status="cancelled").exists():
                raise serializers.ValidationError("An invoice has already been generated for this Purchase Order. Duplicate invoices are not allowed.")
        return value

    def validate_due_date(self, value):
        validate_not_past_date(value, "due_date", self.instance)
        return value


class PaymentSerializer(serializers.ModelSerializer):
    invoice_number = serializers.CharField(source="invoice.invoice_number", read_only=True)
    vendor_name = serializers.CharField(source="invoice.vendor.company_name", read_only=True)
    po_number = serializers.CharField(source="invoice.purchase_order.po_number", read_only=True)
    invoice_total = serializers.DecimalField(source="invoice.amount", max_digits=14, decimal_places=2, read_only=True)

    class Meta:
        model = Payment
        fields = (
            "id",
            "payment_number",
            "invoice",
            "invoice_number",
            "invoice_total",
            "vendor_name",
            "po_number",
            "amount",
            "payment_date",
            "payment_method",
            "transaction_id",
            "status",
            "remarks",
            "created_by",
            "created_at",
            "updated_at",
        )
        read_only_fields = (
            "id",
            "payment_number",
            "invoice_number",
            "invoice_total",
            "vendor_name",
            "po_number",
            "created_by",
            "created_at",
            "updated_at",
        )

    def validate_invoice(self, value):
        if not value:
            raise serializers.ValidationError("Invoice reference is required.")
        if value.status not in ["verified", "partially_paid", "pending_payment"]:
            raise serializers.ValidationError(
                f"Payments can only be recorded for Verified invoices. Current invoice status is '{value.status}'."
            )
        return value

    def validate_payment_date(self, value):
        validate_not_past_date(value, "payment_date", self.instance)
        return value

    def validate(self, attrs):
        invoice = attrs.get("invoice") or (self.instance.invoice if self.instance else None)
        amount = attrs.get("amount") or (self.instance.amount if self.instance else 0)

        if invoice and amount:
            existing_payments_qs = Payment.objects.filter(invoice=invoice).exclude(status="cancelled")
            if self.instance:
                existing_payments_qs = existing_payments_qs.exclude(id=self.instance.id)

            existing_paid = sum(p.amount for p in existing_payments_qs)
            remaining_due = invoice.amount - existing_paid

            if amount > remaining_due:
                raise serializers.ValidationError({
                    "amount": f"Payment amount (₹{amount:,.2f}) exceeds remaining balance due (₹{remaining_due:,.2f}) for Invoice #{invoice.invoice_number}."
                })

        return attrs
