from django.urls import path

from . import views

urlpatterns = [
    path('payment-methods/', views.payment_methods, name='payment-methods'),
    path('create/', views.create_order, name='create-order'),
    path('history/', views.OrderHistoryView.as_view(), name='order-history'),
    path('seller/', views.seller_orders, name='seller-orders'),
    path('items/<int:pk>/advance/', views.advance_item, name='advance-item'),
    path('<int:pk>/', views.OrderDetailView.as_view(), name='order-detail'),
    path('<int:pk>/confirm/', views.confirm_payment, name='confirm-payment'),
    path('<int:pk>/cancel/', views.cancel_order, name='cancel-order'),
]
