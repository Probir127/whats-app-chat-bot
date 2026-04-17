from django.views import View
from django.http import JsonResponse, HttpResponse
from django.views.decorators.csrf import csrf_exempt
from django.utils.decorators import method_decorator
from django.conf import settings
from ..models import Client, Conversation
from ..utils.whatsapp import send_text_message
from ..utils.ai_bot import generate_reply
import json
import logging

logger = logging.getLogger(__name__)

@method_decorator(csrf_exempt, name='dispatch')
class WebhookView(View):

    # ── Step 1: Meta verifies your endpoint once ──────────
    def get(self, request):
        mode         = request.GET.get('hub.mode')
        token        = request.GET.get('hub.verify_token')
        challenge    = request.GET.get('hub.challenge')

        if mode == 'subscribe' and token == settings.WEBHOOK_VERIFY_TOKEN:
            return HttpResponse(challenge, content_type='text/plain')
        return HttpResponse('Forbidden', status=403)

    # ── Step 2: Meta sends message events here ────────────
    def post(self, request):
        try:
            data = json.loads(request.body)
        except json.JSONDecodeError:
            return JsonResponse({'status': 'invalid json'}, status=400)

        try:
            entry   = data['entry'][0]
            change  = entry['changes'][0]['value']
            message = change['messages'][0]
        except (KeyError, IndexError):
            return JsonResponse({'status': 'ignored'})  # not a message event

        phone     = message['from']           # e.g. '8801712345678'
        msg_type  = message.get('type', '')
        msg_id    = message.get('id', '')

        # ── Auto-create client if first time messaging ────
        client, created = Client.objects.get_or_create(
            phone=phone,
            defaults={'service_selected': ''}
        )

        # ── Handle non-text messages ──────────────────────
        if msg_type != 'text':
            if client.bot_enabled:
                reply = "Thanks for your message! 😊 We can currently process text messages only. Please type your query and we'll be happy to help!"
                send_text_message(phone, reply)
                Conversation.objects.create(
                    client=client,
                    direction='outbound',
                    message_text=reply,
                )
            return JsonResponse({'status': 'ok'})

        text = message['text']['body']

        # ── Save first message as service_selected ────────
        if created:
            client.service_selected = text
            client.save(update_fields=['service_selected'])

        # ── Deduplicate & save inbound message ────────────
        if not Conversation.objects.filter(wa_message_id=msg_id).exists():
            Conversation.objects.create(
                client=client,
                direction='inbound',
                message_text=text,
                wa_message_id=msg_id,
            )

        # ── AI Auto-reply (if bot is enabled) ─────────────
        if client.bot_enabled:
            reply = generate_reply(client, text)
            result = send_text_message(phone, reply)

            # Save the bot's outbound reply to conversation log
            Conversation.objects.create(
                client=client,
                direction='outbound',
                message_text=reply,
                wa_message_id=result.get('messages', [{}])[0].get('id', ''),
            )
            logger.info(f"Bot replied to {phone}: {reply[:80]}...")

        return JsonResponse({'status': 'ok'})
