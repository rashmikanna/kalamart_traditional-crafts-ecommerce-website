from rest_framework.permissions import SAFE_METHODS, BasePermission

from .models import SellerProfile


class IsApprovedSeller(BasePermission):
    message = 'Only approved sellers can do this.'

    def has_permission(self, request, view):
        return request.user.is_authenticated and SellerProfile.objects.filter(
            user=request.user, approved=True).exists()


class IsOwnerOrReadOnly(BasePermission):
    message = 'You can only change your own products.'

    def has_object_permission(self, request, view, obj):
        return request.method in SAFE_METHODS or obj.owner == str(request.user.id)
