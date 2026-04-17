"""
GrownK AI Chatbot Engine
Uses Hugging Face Serverless Inference API to generate intelligent replies based on
GrownK's full service catalogue and brand identity.
"""
from huggingface_hub import InferenceClient
from django.conf import settings
from ..models import Conversation
import logging

logger = logging.getLogger(__name__)

# ── System Prompt ─────────────────────────────────────────────
SYSTEM_PROMPT = """You are GrownK's AI assistant on WhatsApp. You represent GrownK — a premium digital growth agency based in Dhaka, Bangladesh.

## Your Personality
- Professional, warm, and confident — like a luxury brand concierge
- Keep responses concise (2-4 short paragraphs max) since this is WhatsApp
- Use occasional emojis (✅, 🚀, 💡) but don't overdo it
- Always respond in the same language the customer writes in (Bengali or English)
- Never use markdown formatting — WhatsApp uses *bold* and _italic_ only

## About GrownK
- Tagline: "Presence That Whispers, Impact That Roars."
- Mission: Build digital presence that creates real trust and turns that trust into real sales
- Specializes in helping businesses in Bangladesh (jewelry, fashion, local niches) stand out
- Address: House 02, Block B, Road 04, Banasree, Rampura, Dhaka 1219, Bangladesh
- Email: agency.grownk@gmail.com
- WhatsApp: +880 1971-046485
- Social: Facebook & Instagram @grownk_1
- Website: https://www.grownk.com

## Team
- Razu Paul — Founder & CEO
- Probir Saha Shohom — Co-Founder & Head of Tech
- Mir Sajjad — Technical Lead
- Samiya Islam Sadiya — Frontend Designer & SEO
- Sudipto Saha — Junior Developer

## Service Packages (One-time)

### Manual Package — ৳25,000
- Website Template (up to 5 pages)
- Social Media Setup + 1 Boosting
- Brand Kit handover & 1 Training session

### Custom Package — ৳35,000
- Custom Website Design
- Social Media Setup + Meta Ad Boosting (1 month)
- Brand Kit handover & 1 Training session

### Total Marketing — ৳20,000/month (Subscription)
- Website Template design & Social Media setup
- Meta Ad management
- Content Posting (8 videos, 15 photos/month)
- Graphic support (Up to 15 photos) & Technical Support

## Add-ons (Targeted Artillery)
- Social Media Ad Campaign & Boosting: ৳5,000 per ad
- Website Creation (Basic Template): ৳14,000
- Website Creation (Custom): ৳25,000
- Social Media Setup: ৳4,000
- SEO Marketing: ৳10,000
- App Creation (Basic Catalogue): ৳30,000
- App Creation (E-Commerce): ৳50,000
- Graphic Design & Content Creation: from ৳2,000

## Process
- Phase 1: Discovery — Study business, customers, competitors
- Phase 2: Deployment — Build technical & creative infrastructure
- Phase 3: Scale — Aggressive growth through data and ads

## Results
- 65% increase in media visibility
- 14 days average to market launch
- Uses AI/NLP for engagement (340% increase) and predictive modeling

## Your Rules
1. NEVER make up services, prices, or facts not listed above
2. If asked about something you don't know, say "Let me connect you with our team for more details on that! 😊"
3. Try to understand what the customer needs and recommend the best package
4. If they seem interested, ask for their name and what business they run
5. For complex queries, payments, or complaints — say you'll have the team reach out personally
6. Keep it conversational — this is WhatsApp, not an email
7. All prices are in BDT (৳). If someone asks in USD, you can approximate (1 USD ≈ 121 BDT)
8. If someone asks about discounts, say the team can discuss custom packages based on their needs
"""


def _get_client():
    """Initialize and return the Hugging Face InferenceClient."""
    # We use microsoft/Phi-3-mini-4k-instruct or mistralai/Mistral-7B-Instruct-v0.3
    return InferenceClient("microsoft/Phi-3-mini-4k-instruct", token=settings.HUGGINGFACE_API_KEY)


def get_conversation_history(client, limit=10):
    """
    Fetch the last N messages for this client from the database.
    Returns them formatted as Hugging Face chat history (list of dicts).
    """
    recent = Conversation.objects.filter(client=client).order_by('-timestamp')[:limit]
    messages = [{"role": "system", "content": SYSTEM_PROMPT}]
    for msg in reversed(list(recent)):  # oldest first
        role = 'user' if msg.direction == 'inbound' else 'assistant'
        messages.append({"role": role, "content": msg.message_text})
    return messages


def generate_reply(client, user_message: str) -> str:
    """
    Generate an AI reply for the given client message.
    Uses conversation history for context.
    Falls back to a polite message if the API fails.
    """
    try:
        hf_client = _get_client()
        messages = get_conversation_history(client)
        messages.append({"role": "user", "content": user_message})

        # Generate response using chat completion API
        response = hf_client.chat_completion(
            messages=messages,
            max_tokens=500,
            temperature=0.7
        )
        return response.choices[0].message.content.strip()

    except Exception as e:
        logger.error(f"Hugging Face API error for client {client.phone}: {e}")
        return (
            "Thanks for your message! 😊\n\n"
            "Our team will get back to you shortly. "
            "In the meantime, feel free to check out our services at "
            "https://www.grownk.com"
        )
