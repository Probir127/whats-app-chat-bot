import requests
from django.conf import settings

def get_base_url():
    return f'https://graph.facebook.com/v18.0/{settings.PHONE_NUMBER_ID}'

def get_headers():
    return {
        'Authorization': f'Bearer {settings.WHATSAPP_TOKEN}',
        'Content-Type': 'application/json',
    }

def send_text_message(to_phone: str, message: str) -> dict:
    """Send a plain text message via WhatsApp Cloud API."""
    payload = {
        'messaging_product': 'whatsapp',
        'to': to_phone,
        'type': 'text',
        'text': {'body': message},
    }
    response = requests.post(f'{get_base_url()}/messages', json=payload, headers=get_headers())
    return response.json()

def send_document(to_phone: str, pdf_url: str, filename: str, caption: str = '') -> dict:
    """Send a PDF document (invoice) via WhatsApp Cloud API."""
    payload = {
        'messaging_product': 'whatsapp',
        'to': to_phone,
        'type': 'document',
        'document': {
            'link': pdf_url,
            'filename': filename,
            'caption': caption,
        },
    }
    response = requests.post(f'{get_base_url()}/messages', json=payload, headers=get_headers())
    return response.json()

def send_reply(to_phone: str, message: str, reply_to_id: str) -> dict:
    """Send a reply to a specific WhatsApp message ID."""
    payload = {
        'messaging_product': 'whatsapp',
        'to': to_phone,
        'context': {'message_id': reply_to_id},
        'type': 'text',
        'text': {'body': message},
    }
    response = requests.post(f'{get_base_url()}/messages', json=payload, headers=get_headers())
    return response.json()
