from bson import ObjectId
from rest_framework import serializers

from .models import Order, OrderItem


class OrderItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = OrderItem
        fields = ['id', 'product_id', 'product_name', 'quantity', 'price', 'image', 'status']


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True)

    class Meta:
        model = Order
        fields = ['id', 'created_at', 'shipping_address', 'payment_method',
                  'total_price', 'status', 'paid', 'items']


class CartItemSerializer(serializers.Serializer):
    product_id = serializers.CharField()
    quantity = serializers.IntegerField(min_value=1, max_value=100)

    def validate_product_id(self, value):
        if not ObjectId.is_valid(value):
            raise serializers.ValidationError('Invalid product.')
        return value


class CheckoutSerializer(serializers.Serializer):
    """What the browser may decide. Prices and totals are not in this list."""
    shipping_address = serializers.CharField(max_length=500)
    payment_method = serializers.ChoiceField(choices=Order.Payment.choices)
    items = CartItemSerializer(many=True, allow_empty=False, max_length=50)

    def validate_items(self, items):
        ids = [i['product_id'] for i in items]
        if len(ids) != len(set(ids)):
            raise serializers.ValidationError('Each product can only be listed once.')
        return items
