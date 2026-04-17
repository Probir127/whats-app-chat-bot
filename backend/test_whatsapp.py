import os
import django
import sys
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# Setup Django environment
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "grownk_backend.settings")
django.setup()

from core.utils.whatsapp import send_text_message

def test_whatsapp_api():
    # The number you provided: 01971046485 (Formatted for WhatsApp: 8801971046485)
    target_number = "8801971046485"
    message = "Hello! 👋 This is a test message from your GrownK Dashboard. Your Meta WhatsApp API is working perfectly!"
    
    print(f"🔄 Attempting to send test message to: {target_number}...")
    
    try:
        response = send_text_message(target_number, message)
        print("\n✅ Response from Meta API:")
        print(response)
        
        if response.get('error'):
            print("\n❌ ERROR: Check your WHATSAPP_TOKEN and PHONE_NUMBER_ID in the .env file.")
        else:
            print("\n🎉 SUCCESS! The message was sent.")
            
    except Exception as e:
        print(f"\n❌ Exception occurred: {e}")

if __name__ == "__main__":
    test_whatsapp_api()
