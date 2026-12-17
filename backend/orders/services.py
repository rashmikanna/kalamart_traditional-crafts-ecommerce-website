"""Order rules. Views stay thin and everything about money and stock is here."""
from decimal import Decimal

from django.db import transaction
from rest_framework.exceptions import ValidationError

from nosql_notifications.models_nosql import notify
from nosql_products.models_nosql import Product

from .models import Order, OrderItem


def reserve(product_id, quantity):
    """Take stock only if enough is left.

    The check and the subtraction are one MongoDB operation, so two people
    can't both buy the last piece.
    """
    return bool(Product.objects(id=product_id, available=True, stock__gte=quantity)
                .update_one(dec__stock=quantity))


def release(lines):
    for product_id, quantity in lines:
        Product.objects(id=product_id).update_one(inc__stock=quantity)


def place_order(user, shipping_address, payment_method, items):
    reserved = []
    try:
        lines = []
        for item in items:
            product = Product.objects(id=item['product_id']).first()
            if not product or not reserve(item['product_id'], item['quantity']):
                name = product.name if product else 'A product in your cart'
                raise ValidationError({'error': f'{name} is out of stock or no longer available.'})
            reserved.append((item['product_id'], item['quantity']))
            lines.append(OrderItem(
                product_id=str(product.id), seller_id=product.owner,
                product_name=product.name, quantity=item['quantity'],
                price=Decimal(str(product.price)).quantize(Decimal('0.01')),
                image=product.images[0] if product.images else '',
            ))
        is_cod = payment_method == Order.Payment.COD
        with transaction.atomic():
            order = Order.objects.create(
                user=user, shipping_address=shipping_address, payment_method=payment_method,
                total_price=sum(line.price * line.quantity for line in lines),
                status=Order.Status.PROCESSING if is_cod else Order.Status.AWAITING_PAYMENT,
            )
            for line in lines:
                line.order = order
            OrderItem.objects.bulk_create(lines)
    except Exception:
        release(reserved)
        raise
    if is_cod:
        notify_sellers(order)
    return order


def notify_sellers(order):
    for seller_id in set(order.items.values_list('seller_id', flat=True)):
        notify(seller_id, 'New order', f'You have a new order (#{order.id}).')


def mark_paid(order_id):
    """Call only after the payment provider has confirmed the payment."""
    with transaction.atomic():
        order = Order.objects.select_for_update().get(pk=order_id)
        if order.paid:
            return order
        order.paid = True
        order.status = (Order.Status.REFUND_DUE if order.status == Order.Status.CANCELLED
                        else Order.Status.PROCESSING)
        order.save()
    if order.status == Order.Status.PROCESSING:
        notify_sellers(order)
    return order


def cancel_unpaid(order_id):
    """Cancel an order that was never paid and put its stock back."""
    with transaction.atomic():
        order = Order.objects.select_for_update().get(pk=order_id)
        if order.status != Order.Status.AWAITING_PAYMENT:
            return False
        order.status = Order.Status.CANCELLED
        order.save()
    release(order.items.values_list('product_id', 'quantity'))
    return True
