from django.urls import path

from .views import craft_detail, craft_list

urlpatterns = [
    path('', craft_list, name='craft-list'),
    path('<slug:slug>/', craft_detail, name='craft-detail'),
]
