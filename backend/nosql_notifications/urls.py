from django.urls import path

from .views import mark_all_read, my_notifications

urlpatterns = [
    path('', my_notifications, name='notifications'),
    path('read/', mark_all_read, name='notifications-read'),
]
