from django.urls import path
from .views import auth_views, client_views, conversation_views
from .views import invoice_views, dashboard_views, whatsapp_views, service_views, bot_test_views

urlpatterns = [
    # Auth
    path('auth/login/',   auth_views.LoginView.as_view()),
    path('auth/refresh/', auth_views.RefreshView.as_view()),
    path('auth/me/',      auth_views.MeView.as_view()),

    # Dashboard
    path('dashboard/stats/', dashboard_views.StatsView.as_view()),

    # Clients
    path('clients/',         client_views.ClientListCreateView.as_view()),
    path('clients/<uuid:pk>/', client_views.ClientDetailView.as_view()),

    # Conversations
    path('conversations/<uuid:client_id>/', conversation_views.ConversationListView.as_view()),
    path('conversations/send/',             conversation_views.SendMessageView.as_view()),

    # Invoices
    path('invoices/',              invoice_views.InvoiceListCreateView.as_view()),
    path('invoices/<uuid:pk>/',    invoice_views.InvoiceDetailView.as_view()),
    path('invoices/<uuid:pk>/pdf/',  invoice_views.GeneratePDFView.as_view()),
    path('invoices/<uuid:pk>/send/', invoice_views.SendInvoiceView.as_view()),
    # Services
    path('services/',            service_views.ServiceListView.as_view()),

    # WhatsApp webhook (no auth required — Meta calls this)
    path('whatsapp/', whatsapp_views.WebhookView.as_view()),

    # Bot toggle
    path('clients/<uuid:client_id>/toggle-bot/', conversation_views.ToggleBotView.as_view()),
    
    # Bot UI Sandbox
    path('bot-test/', bot_test_views.BotTestView.as_view()),
    path('bot-test/clear/', bot_test_views.BotTestClearView.as_view()),
]
