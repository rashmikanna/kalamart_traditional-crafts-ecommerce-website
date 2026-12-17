from django.contrib import admin

from .models import ContactMessage

admin.site.register(ContactMessage, list_display=('name', 'email', 'created_at'))
