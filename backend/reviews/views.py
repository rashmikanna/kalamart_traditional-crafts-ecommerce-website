from bson import ObjectId
from django.http import Http404
from rest_framework import serializers
from rest_framework.permissions import IsAuthenticatedOrReadOnly
from rest_framework.response import Response
from rest_framework.views import APIView

from nosql_products.models_nosql import Product

from .models_nosql import Review


class ReviewSerializer(serializers.Serializer):
    id = serializers.CharField(read_only=True)
    user = serializers.CharField(read_only=True)
    rating = serializers.IntegerField(min_value=1, max_value=5)
    comment = serializers.CharField(max_length=1000)
    created_at = serializers.DateTimeField(read_only=True)


class ProductReviews(APIView):
    permission_classes = [IsAuthenticatedOrReadOnly]

    def get(self, request, product_id):
        return Response(ReviewSerializer(Review.objects(product_id=product_id), many=True).data)

    def post(self, request, product_id):
        product = Product.objects(id=product_id).first() if ObjectId.is_valid(product_id) else None
        if not product:
            raise Http404
        if product.owner == str(request.user.id):
            return Response({'detail': "You can't review your own product."}, status=403)
        serializer = ReviewSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        # One review per person per product: posting again updates the old one.
        key = {'product_id': product_id, 'user': request.user.username}
        review = Review.objects(**key).first() or Review(**key)
        review.rating = serializer.validated_data['rating']
        review.comment = serializer.validated_data['comment']
        review.save()
        return Response(ReviewSerializer(review).data, status=201)
