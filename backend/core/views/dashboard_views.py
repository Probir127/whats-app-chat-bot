from rest_framework.views import APIView
from rest_framework.response import Response
from django.db.models import Sum
from django.utils import timezone
from ..models import Client, Conversation, Invoice

class StatsView(APIView):
    def get(self, request):
        today = timezone.now().date()
        return Response({
            'total_clients':    Client.objects.count(),
            'leads':            Client.objects.filter(status='lead').count(),
            'active':           Client.objects.filter(status='active').count(),
            'invoiced':         Client.objects.filter(status='invoiced').count(),
            'completed':        Client.objects.filter(status='completed').count(),
            'total_invoices':   Invoice.objects.count(),
            'pending_invoices': Invoice.objects.filter(status='sent').count(),
            'paid_invoices':    Invoice.objects.filter(status='paid').count(),
            'total_revenue':    Invoice.objects.filter(status='paid').aggregate(
                                    total=Sum('total_amount'))['total'] or 0,
            'messages_today':   Conversation.objects.filter(
                                    timestamp__date=today).count(),
        })
