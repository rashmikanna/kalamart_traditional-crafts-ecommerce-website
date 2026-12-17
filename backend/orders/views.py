import logging

from django.shortcuts import get_object_or_404
from rest_framework import generics
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from nosql_notifications.models_nosql import notify
from seller_panel.permissions import IsApprovedSeller

from . import gateways, services
from .models import Order, OrderItem
from .serializers import CheckoutSerializer, OrderSerializer

log = logging.getLogger(__name__)


@api_view(['GET'])
@permission_classes([AllowAny])
def payment_methods(request):
    return Response([{'value': m.value, 'label': m.label} for m in gateways.enabled_methods()])


@api_view(['POST'])
def create_order(request):
    serializer = CheckoutSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    if serializer.validated_data['payment_method'] not in gateways.enabled_methods():
        return Response({'error': 'This payment method is not available.'}, status=400)

    order = services.place_order(request.user, **serializer.validated_data)
    payment = None
    if order.payment_method != Order.Payment.COD:
        try:
            order.gateway_id, payment = gateways.start(order)
            order.save(update_fields=['gateway_id'])
        except Exception:
            log.exception('Could not start payment for order %s', order.id)
            services.cancel_unpaid(order.id)
            return Response({'error': 'The payment service is not responding. Please try again.'}, status=502)
    return Response({**OrderSerializer(order).data, 'payment': payment}, status=201)


@api_view(['POST'])
def confirm_payment(request, pk):
    order = get_object_or_404(Order, pk=pk, user=request.user)
    if not order.paid:
        try:
            paid = gateways.is_paid(order, request.data)
        except Exception:
            log.exception('Could not check payment for order %s', order.id)
            return Response({'error': 'Could not check the payment. Please try again.'}, status=502)
        if not paid:
            return Response({'error': 'This payment has not been completed.'}, status=402)
        order = services.mark_paid(order.id)
    return Response(OrderSerializer(order).data)


@api_view(['POST'])
def cancel_order(request, pk):
    order = get_object_or_404(Order, pk=pk, user=request.user)
    if not services.cancel_unpaid(order.id):
        return Response({'error': 'Only unpaid online orders can be cancelled.'}, status=400)
    return Response({'message': 'Order cancelled.'})


class MyOrders:
    serializer_class = OrderSerializer

    def get_queryset(self):
        return (Order.objects.filter(user=self.request.user)
                .prefetch_related('items').order_by('-created_at'))


class OrderDetailView(MyOrders, generics.RetrieveAPIView):
    pass


class OrderHistoryView(MyOrders, generics.ListAPIView):
    pass


@api_view(['GET'])
@permission_classes([IsApprovedSeller])
def seller_orders(request):
    """Orders that contain this seller's products, showing only their own items."""
    items = (OrderItem.objects.filter(seller_id=str(request.user.id), order__status=Order.Status.PROCESSING)
             .select_related('order').order_by('-order__created_at', 'id'))
    orders = {}
    for item in items:
        order = item.order
        entry = orders.setdefault(order.id, {
            'order_id': order.id,
            'placed_on': order.created_at,
            'shipping_address': order.shipping_address,
            'payment_method': order.payment_method,
            'paid': order.paid,
            'items': [],
        })
        entry['items'].append({
            'id': item.id, 'product_name': item.product_name, 'quantity': item.quantity,
            'price': item.price, 'image': item.image, 'status': item.status,
        })
    return Response(list(orders.values()))


NEXT_STATUS = {
    OrderItem.Status.PROCESSING: OrderItem.Status.SHIPPED,
    OrderItem.Status.SHIPPED: OrderItem.Status.DELIVERED,
}


@api_view(['POST'])
@permission_classes([IsApprovedSeller])
def advance_item(request, pk):
    """Processing -> Shipped -> Delivered, by the seller of that item."""
    item = get_object_or_404(
        OrderItem, pk=pk, seller_id=str(request.user.id), order__status=Order.Status.PROCESSING)
    if item.status not in NEXT_STATUS:
        return Response({'error': 'This item is already delivered.'}, status=400)
    item.status = NEXT_STATUS[item.status]
    item.save(update_fields=['status'])
    notify(item.order.user_id, f'{item.product_name}: {item.status.lower()}', f'Order #{item.order_id}')
    return Response({'status': item.status})
