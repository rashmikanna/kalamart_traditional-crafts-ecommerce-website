from django.urls import path

from .views import seller_products, seller_signup, seller_status

urlpatterns = [
    path('signup/', seller_signup, name='seller-signup'),
    path('status/', seller_status, name='seller-status'),
    path('products/', seller_products, name='seller-products'),
]
