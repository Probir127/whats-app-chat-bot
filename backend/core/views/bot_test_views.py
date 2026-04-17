from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from ..models import Client, Conversation
from ..utils.ai_bot import generate_reply
from rest_framework import status

TEST_BOT_PHONE = "TEST_BOT_000"

class BotTestView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        """Fetch history for the test bot"""
        client, _ = Client.objects.get_or_create(
            phone=TEST_BOT_PHONE,
            defaults={'name': 'Bot Simulator', 'status': 'lead', 'bot_enabled': True}
        )
        
        conversations = Conversation.objects.filter(client=client).order_by('timestamp')
        data = [
            {
                'id': msg.id,
                'direction': msg.direction,
                'message_text': msg.message_text,
                'timestamp': msg.timestamp
            }
            for msg in conversations
        ]
        return Response(data)

    def post(self, request):
        """Send a message to the test bot"""
        message_text = request.data.get('message', '').strip()
        if not message_text:
            return Response({"error": "Message is required"}, status=status.HTTP_400_BAD_REQUEST)

        # Get or create dummy client
        client, _ = Client.objects.get_or_create(
            phone=TEST_BOT_PHONE,
            defaults={'name': 'Bot Simulator', 'status': 'lead', 'bot_enabled': True}
        )

        # Save user message
        Conversation.objects.create(
            client=client,
            direction='inbound',
            message_text=message_text
        )

        # Generate AI response
        ai_reply = generate_reply(client, message_text)

        # Save AI message
        ai_msg = Conversation.objects.create(
            client=client,
            direction='outbound',
            message_text=ai_reply
        )

        return Response({
            'reply': ai_reply,
            'id': ai_msg.id,
            'timestamp': ai_msg.timestamp
        })

class BotTestClearView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        """Clear the chat history for the test bot"""
        client = Client.objects.filter(phone=TEST_BOT_PHONE).first()
        if client:
            Conversation.objects.filter(client=client).delete()
        return Response({"status": "History cleared"})
