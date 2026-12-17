import re

from bson import ObjectId
from django.http import Http404
from rest_framework import viewsets
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from seller_panel.permissions import IsApprovedSeller, IsOwnerOrReadOnly

from .models_nosql import Category, Product
from .serializers import CategorySerializer, ProductSerializer
from .uploads import upload_image_file

MAX_SPIN_FRAMES = 36


def to_float(value):
    try:
        return float(value)
    except (TypeError, ValueError):
        return None


class CategoryViewSet(viewsets.ViewSet):
    """Read-only. Categories are created by the seed command."""
    permission_classes = [AllowAny]

    def list(self, request):
        return Response(CategorySerializer(Category.objects, many=True).data)


class ProductViewSet(viewsets.ViewSet):
    """Anyone can browse. Approved sellers can add products and change their own."""

    def get_permissions(self):
        if self.action in ('list', 'retrieve', 'list_tags'):
            return [AllowAny()]
        return [IsApprovedSeller(), IsOwnerOrReadOnly()]

    def get_object(self, pk):
        product = Product.objects(id=pk).first() if ObjectId.is_valid(pk) else None
        if not product:
            raise Http404
        self.check_object_permissions(self.request, product)
        return product

    def list(self, request):
        products = self.filter(Product.objects, request.query_params)
        limit = request.query_params.get('limit', '')
        if limit.isdigit() and int(limit):
            products = products.limit(int(limit))
        return Response(ProductSerializer(products, many=True).data)

    def filter(self, qs, params):
        category = params.get('category')
        if category:
            if category.lower() == 'handloom':
                matches = Category.objects(name__icontains='loom')
            elif category.lower() == 'gift':
                matches = Category.objects(name__in=['Silver Crafts', 'Paintings & Art'])
            elif ObjectId.is_valid(category):
                matches = Category.objects(id=category)
            else:
                matches = Category.objects(name__iexact=category)
            qs = qs.filter(category__in=list(matches))

        if params.get('available', '').lower() == 'true':
            qs = qs.filter(available=True, stock__gt=0)

        low, high = to_float(params.get('min_price')), to_float(params.get('max_price'))
        if low is not None:
            qs = qs.filter(price__gte=low)
        if high is not None:
            qs = qs.filter(price__lte=high)

        tags = [t.strip() for t in params.get('tags', '').split(',') if t.strip()]
        if tags:
            qs = qs.filter(tags__all=tags)

        q = params.get('q', '').strip()[:100]
        if q:
            # Escaped, so symbols like "(" are searched for and not run as a pattern.
            pattern = {'$regex': re.escape(q), '$options': 'i'}
            qs = qs.filter(__raw__={'$or': [
                {'name': pattern}, {'description': pattern}, {'tags': pattern},
            ]})

        order = {
            'price_asc': 'price', 'price_desc': '-price',
            'new': '-created_at', 'newest': '-created_at',
        }.get(params.get('sort'))
        return qs.order_by(order) if order else qs

    def retrieve(self, request, pk=None):
        return Response(ProductSerializer(self.get_object(pk)).data)

    def create(self, request):
        serializer = ProductSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save(owner=str(request.user.id))
        return Response(serializer.data, status=201)

    def update(self, request, pk=None, partial=False):
        serializer = ProductSerializer(self.get_object(pk), data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)

    def partial_update(self, request, pk=None):
        return self.update(request, pk, partial=True)

    def destroy(self, request, pk=None):
        self.get_object(pk).delete()
        return Response(status=204)

    @action(detail=False, url_path='tags')
    def list_tags(self, request):
        return Response(sorted(t for t in Product.objects.distinct('tags') if t))

    @action(detail=True, methods=['post'], url_path='upload-spin-frames')
    def upload_spin_frames(self, request, pk=None):
        product = self.get_object(pk)
        frames = request.FILES.getlist('frames')
        if not 1 <= len(frames) <= MAX_SPIN_FRAMES:
            return Response({'error': f'Choose between 1 and {MAX_SPIN_FRAMES} images.'}, status=400)
        product.spin_frames = [upload_image_file(f) for f in frames]
        product.save()
        return Response({'spin_frames': product.spin_frames})


@api_view(['POST'])
@permission_classes([IsApprovedSeller])
def upload_image(request):
    image = request.FILES.get('image')
    if not image:
        return Response({'error': 'No image provided.'}, status=400)
    return Response({'image_url': upload_image_file(image)})
