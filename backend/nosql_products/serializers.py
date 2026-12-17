from bson import ObjectId
from rest_framework import serializers

from nosql_crafts.models_nosql import Craft

from .models_nosql import Category, Product


class CategorySerializer(serializers.Serializer):
    id = serializers.CharField(read_only=True)
    name = serializers.CharField(read_only=True)
    description = serializers.CharField(read_only=True)


class CategoryField(serializers.Field):
    """Category document <-> its id."""

    def to_internal_value(self, value):
        category = Category.objects(id=value).first() if ObjectId.is_valid(str(value)) else None
        if not category:
            raise serializers.ValidationError('Invalid category.')
        return category

    def to_representation(self, category):
        return str(category.id)


class CraftField(serializers.Field):
    """Craft document <-> its slug."""

    def to_internal_value(self, value):
        craft = Craft.objects(slug=str(value)).first()
        if not craft:
            raise serializers.ValidationError('Invalid craft.')
        return craft

    def to_representation(self, craft):
        return getattr(craft, 'slug', None)


class ProductSerializer(serializers.Serializer):
    id = serializers.CharField(read_only=True)
    owner = serializers.CharField(read_only=True)
    name = serializers.CharField(max_length=200)
    description = serializers.CharField(allow_blank=True, required=False, max_length=5000)
    price = serializers.FloatField(min_value=1, max_value=10_000_000)
    stock = serializers.IntegerField(min_value=0, max_value=100_000)
    category = CategoryField()
    craft = CraftField(required=False, allow_null=True)
    images = serializers.ListField(child=serializers.URLField(), required=False, max_length=10)
    spin_frames = serializers.ListField(child=serializers.URLField(), read_only=True)
    tags = serializers.ListField(child=serializers.CharField(max_length=60), required=False, max_length=20)
    available = serializers.BooleanField(required=False)
    specifications = serializers.DictField(child=serializers.CharField(max_length=500), required=False)
    created_at = serializers.DateTimeField(read_only=True)

    def validate_price(self, value):
        return round(value, 2)

    def create(self, validated_data):
        return Product(**validated_data).save()

    def update(self, product, validated_data):
        for field, value in validated_data.items():
            setattr(product, field, value)
        return product.save()
