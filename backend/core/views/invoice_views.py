from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import generics
from django.shortcuts import get_object_or_404
from django.utils import timezone
from django.conf import settings
from ..models import Invoice
from ..serializers import InvoiceSerializer
from ..utils.pdf import generate_invoice_pdf
from ..utils.whatsapp import send_document

class InvoiceListCreateView(generics.ListCreateAPIView):
    queryset = Invoice.objects.all()
    serializer_class = InvoiceSerializer

class InvoiceDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = Invoice.objects.all()
    serializer_class = InvoiceSerializer

class GeneratePDFView(APIView):
    def get(self, request, pk):
        invoice = get_object_or_404(Invoice, pk=pk)
        invoice.pdf_path = generate_invoice_pdf(invoice)
        invoice.save()
        return Response({'status': 'success', 'pdf_path': invoice.pdf_path})

class SendInvoiceView(APIView):
    def post(self, request, pk):
        invoice = get_object_or_404(Invoice, pk=pk)

        # Step 1: Generate PDF if not already done
        if not invoice.pdf_path:
            invoice.pdf_path = generate_invoice_pdf(invoice)
            invoice.save()

        # Step 2: Build public URL for the PDF
        pdf_url = request.build_absolute_uri(
            settings.MEDIA_URL + invoice.pdf_path
        )

        # Step 3: Send via WhatsApp
        caption = f'Hi! Here is your invoice {invoice.invoice_number} from GrownK. Total: {invoice.currency} {invoice.total_amount}.'
        result = send_document(
            to_phone=invoice.client.phone,
            pdf_url=pdf_url,
            filename=f'GrownK_{invoice.invoice_number}.pdf',
            caption=caption,
        )

        # Step 4: Update invoice status
        invoice.status = 'sent'
        invoice.sent_at = timezone.now()
        invoice.save()

        # Step 5: Update client status
        invoice.client.status = 'invoiced'
        invoice.client.save()

        return Response({'status': 'sent', 'whatsapp_response': result})
