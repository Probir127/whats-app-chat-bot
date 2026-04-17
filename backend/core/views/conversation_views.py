from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import generics
from django.shortcuts import get_object_or_404
from ..models import Client, Conversation
from ..serializers import ConversationSerializer
from ..utils.whatsapp import send_text_message

class ConversationListView(generics.ListAPIView):
    serializer_class = ConversationSerializer
    def get_queryset(self):
        client_id = self.kwargs['client_id']
        return Conversation.objects.filter(client_id=client_id)

class SendMessageView(APIView):
    def post(self, request):
        client_id = request.data.get('client_id')
        message_text = request.data.get('message')
        client = get_object_or_404(Client, id=client_id)
        
        # Send via WhatsApp API
        result = send_text_message(client.phone, message_text)
        
        # Save to logs
        Conversation.objects.create(
            client=client,
            direction='outbound',
            message_text=message_text,
            wa_message_id=result.get('messages', [{}])[0].get('id', '')
        )

        # Auto-disable bot when team member sends a manual message
        if client.bot_enabled:
            client.bot_enabled = False
            client.save(update_fields=['bot_enabled'])
        
        return Response({'status': 'sent', 'bot_enabled': client.bot_enabled, 'whatsapp_response': result})


class ToggleBotView(APIView):
    """Toggle the AI chatbot on/off for a specific client."""
    def post(self, request, client_id):
        client = get_object_or_404(Client, id=client_id)
        client.bot_enabled = not client.bot_enabled
        client.save(update_fields=['bot_enabled'])
        return Response({
            'status': 'ok',
            'bot_enabled': client.bot_enabled,
            'message': f"Bot {'enabled' if client.bot_enabled else 'disabled'} for {client.phone}"
        })
