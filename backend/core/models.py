from django.db import models
from django.contrib.auth.models import User
from django.utils import timezone
import uuid

class Client(models.Model):
    STATUS_CHOICES = [
        ('lead',      'Lead'),        # just messaged, not yet engaged
        ('active',    'Active'),      # team is working with them
        ('invoiced',  'Invoiced'),    # invoice sent, waiting payment
        ('completed', 'Completed'),   # paid and done
    ]
    id               = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name             = models.CharField(max_length=255, blank=True)  # filled in later by team
    phone            = models.CharField(max_length=30, unique=True)  # WhatsApp number e.g. 8801712345678
    service_selected = models.CharField(max_length=255, blank=True)  # parsed from first message
    status           = models.CharField(max_length=20, choices=STATUS_CHOICES, default='lead')
    bot_enabled      = models.BooleanField(default=True)  # AI chatbot auto-reply toggle
    notes            = models.TextField(blank=True)  # internal team notes
    created_at       = models.DateTimeField(auto_now_add=True)
    updated_at       = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f'{self.phone} — {self.service_selected}'

class Conversation(models.Model):
    DIRECTION_CHOICES = [
        ('inbound',  'Inbound'),   # customer sent this
        ('outbound', 'Outbound'),  # team sent this
    ]
    id            = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    client        = models.ForeignKey(Client, on_delete=models.CASCADE, related_name='conversations')
    direction     = models.CharField(max_length=10, choices=DIRECTION_CHOICES)
    message_text  = models.TextField()
    wa_message_id = models.CharField(max_length=255, blank=True)  # Meta's message ID
    timestamp     = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['timestamp']  # oldest first for chat display

class Service(models.Model):
    id          = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name        = models.CharField(max_length=255)  # e.g. 'Total Management'
    description = models.TextField(blank=True)
    base_price  = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    is_active   = models.BooleanField(default=True)

    def __str__(self):
        return self.name

class Invoice(models.Model):
    STATUS_CHOICES = [
        ('draft',  'Draft'),   # created but not sent yet
        ('sent',   'Sent'),    # sent to client via WhatsApp
        ('paid',   'Paid'),    # client confirmed payment
        ('overdue','Overdue'), # sent but not paid in time
    ]
    id           = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    client       = models.ForeignKey(Client, on_delete=models.CASCADE, related_name='invoices')
    invoice_number = models.CharField(max_length=50, unique=True)  # e.g. GRK-2026-001
    items        = models.JSONField()  # list of {service, description, quantity, unit_price}
    subtotal     = models.DecimalField(max_digits=12, decimal_places=2)
    tax_percent  = models.DecimalField(max_digits=5, decimal_places=2, default=0)
    total_amount = models.DecimalField(max_digits=12, decimal_places=2)
    currency     = models.CharField(max_length=5, default='BDT')
    status       = models.CharField(max_length=10, choices=STATUS_CHOICES, default='draft')
    pdf_path     = models.CharField(max_length=500, blank=True)  # path to stored PDF
    notes        = models.TextField(blank=True)
    created_at   = models.DateTimeField(auto_now_add=True)
    sent_at      = models.DateTimeField(null=True, blank=True)

    def save(self, *args, **kwargs):
        # auto-generate invoice number if new
        if not self.invoice_number:
            year = timezone.now().year
            count = Invoice.objects.filter(created_at__year=year).count() + 1
            self.invoice_number = f'GRK-{year}-{count:03d}'
        super().save(*args, **kwargs)

class TeamMember(models.Model):
    ROLE_CHOICES = [
        ('admin',    'Admin'),
        ('manager',  'Manager'),
        ('member',   'Member'),
    ]
    user   = models.OneToOneField(User, on_delete=models.CASCADE)
    role   = models.CharField(max_length=20, choices=ROLE_CHOICES, default='member')
    phone  = models.CharField(max_length=30, blank=True)
    avatar = models.ImageField(upload_to='avatars/', blank=True)
