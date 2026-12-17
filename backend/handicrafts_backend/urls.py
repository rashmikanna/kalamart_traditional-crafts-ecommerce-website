from django.contrib import admin
from django.urls import include, path
from rest_framework_simplejwt.views import TokenRefreshView

from accounts.views import LoginView
from .views import home

urlpatterns = [
    path('', home),
    path('admin/', admin.site.urls),
    path('api/token/', LoginView.as_view(), name='token_obtain_pair'),
    path('api/token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('api/', include('accounts.urls')),
    path('api/crafts/', include('nosql_crafts.urls')),
    path('api/products/', include('nosql_products.urls')),
    path('api/products/', include('reviews.urls')),
    path('api/usersdata/', include('nosql_usersdata.urls')),
    path('api/notifications/', include('nosql_notifications.urls')),
    path('api/seller/', include('seller_panel.urls')),
    path('api/orders/', include('orders.urls')),
    path('api/contact/', include('support.urls')),
]
