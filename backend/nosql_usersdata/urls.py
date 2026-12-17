from django.urls import path

from .views import add_product, get_user_wishlist, remove_product

urlpatterns = [
    path('wishlist/', get_user_wishlist, name='wishlist'),
    path('wishlist/add_product/', add_product, name='wishlist-add'),
    path('wishlist/remove_product/', remove_product, name='wishlist-remove'),
]
