from django.views import View
from django.http import JsonResponse, HttpResponse
from django.views.decorators.csrf import csrf_exempt
from django.utils.decorators import method_decorator
from django.conf import settings
from ..models import Client, Conversation
from ..utils.whatsapp import send_text_message
import json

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

        # Only handle text messages for now
        if msg_type != 'text':
            return JsonResponse({'status': 'ok'})

        text = message['text']['body']

        # ── Auto-create client if first time messaging ────
        client, created = Client.objects.get_or_create(
            phone=phone,
            defaults={'service_selected': text}
        )

        # ── Auto-save message to conversation log ─────────
        # Deduplicate using WhatsApp message ID
        if not Conversation.objects.filter(wa_message_id=msg_id).exists():
            Conversation.objects.create(
                client=client,
                direction='inbound',
                message_text=text,
                wa_message_id=msg_id,
            )

        # ── Auto-reply only on first message ──────────────
        if created:
            reply = (
                f'Hi! Thanks for reaching out to GrownK. ✅\n\n'
                f'We received your interest in: *{text}*\n\n'
                f'Our team will get back to you shortly!'
            )
            send_text_message(phone, reply)

        return JsonResponse({'status': 'ok'})
