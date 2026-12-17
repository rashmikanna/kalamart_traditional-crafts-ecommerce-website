from django.urls import path

from .views import ActivateView, SignupView

urlpatterns = [
    path('signup/', SignupView.as_view(), name='signup'),
    path('activate/<uidb64>/<token>/', ActivateView.as_view(), name='activate'),
]
