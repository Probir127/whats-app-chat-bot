from rest_framework import generics
from ..models import Client
from ..serializers import ClientSerializer

class ClientListCreateView(generics.ListCreateAPIView):
    queryset = Client.objects.all()
    serializer_class = ClientSerializer
    search_fields = ['name', 'phone']
    filterset_fields = ['status']

class ClientDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = Client.objects.all()
    serializer_class = ClientSerializer
