from django.conf import settings
from rest_framework.decorators import api_view, parser_classes, permission_classes
from rest_framework.parsers import MultiPartParser
from rest_framework.response import Response

from nosql_products.models_nosql import Product
from nosql_products.serializers import ProductSerializer

from .models import SellerProfile
from .permissions import IsApprovedSeller
from .serializers import SellerProfileSerializer


@api_view(['POST'])
@parser_classes([MultiPartParser])
def seller_signup(request):
    if settings.DEMO_MODE:
        return Response({'detail': 'Seller applications are switched off in this demo.'}, status=403)
    if SellerProfile.objects.filter(user=request.user).exists():
        return Response({'detail': 'You have already applied to sell.'}, status=400)
    serializer = SellerProfileSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    serializer.save(user=request.user)
    return Response({'detail': 'Application submitted, pending approval.'}, status=201)


@api_view(['GET'])
def seller_status(request):
    profile = SellerProfile.objects.filter(user=request.user).first()
    return Response({'applied': profile is not None, 'approved': bool(profile and profile.approved)})


@api_view(['GET'])
@permission_classes([IsApprovedSeller])
def seller_products(request):
    products = Product.objects(owner=str(request.user.id)).order_by('-created_at')
    return Response(ProductSerializer(products, many=True).data)
