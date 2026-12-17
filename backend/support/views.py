from rest_framework import generics, serializers
from rest_framework.permissions import AllowAny

from .models import ContactMessage


class ContactSerializer(serializers.ModelSerializer):
    class Meta:
        model = ContactMessage
        fields = ['name', 'email', 'message']


class ContactView(generics.CreateAPIView):
    """Messages from the Contact page. Staff read them in the admin site."""
    serializer_class = ContactSerializer
    permission_classes = [AllowAny]
    throttle_scope = 'contact'
