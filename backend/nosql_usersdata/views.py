from bson import ObjectId
from rest_framework.decorators import api_view
from rest_framework.response import Response

from nosql_products.models_nosql import Product
from nosql_products.serializers import ProductSerializer

from .models_nosql import Wishlist


def get_product(request):
    product_id = str(request.data.get('product_id') or '')
    return Product.objects(id=product_id).first() if ObjectId.is_valid(product_id) else None


@api_view(['GET'])
def get_user_wishlist(request):
    wishlist = Wishlist.objects(user_id=str(request.user.id)).first()
    # Entries whose product no longer exists come back as plain references.
    products = [p for p in wishlist.products if isinstance(p, Product)] if wishlist else []
    return Response(ProductSerializer(products, many=True).data)


@api_view(['POST'])
def add_product(request):
    product = get_product(request)
    if not product:
        return Response({'message': 'Product not found.'}, status=404)
    Wishlist.objects(user_id=str(request.user.id)).update_one(add_to_set__products=product, upsert=True)
    return Response({'message': 'Product added to wishlist.'})


@api_view(['POST'])
def remove_product(request):
    product = get_product(request)
    if not product:
        return Response({'message': 'Product not found.'}, status=404)
    Wishlist.objects(user_id=str(request.user.id)).update_one(pull__products=product)
    return Response({'message': 'Product removed from wishlist.'})
