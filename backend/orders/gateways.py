"""Stripe and Razorpay. Both run only when their keys are set in .env."""
import time

import razorpay
import stripe
from django.conf import settings

from .models import Order


def enabled_methods():
    methods = [Order.Payment.COD]
    if settings.RAZORPAY_KEY_ID and settings.RAZORPAY_KEY_SECRET:
        methods.append(Order.Payment.RAZORPAY)
    if settings.STRIPE_SECRET_KEY:
        methods.append(Order.Payment.CARD)
    return methods


def razorpay_client():
    return razorpay.Client(auth=(settings.RAZORPAY_KEY_ID, settings.RAZORPAY_KEY_SECRET))


def start(order):
    """Open a payment for this order's own total. Returns (gateway id, data for the browser)."""
    paise = int(order.total_price * 100)
    if order.payment_method == Order.Payment.CARD:
        session = stripe.checkout.Session.create(
            api_key=settings.STRIPE_SECRET_KEY,
            mode='payment',
            line_items=[{
                'quantity': 1,
                'price_data': {
                    'currency': 'inr', 'unit_amount': paise,
                    'product_data': {'name': f'KalaMart order #{order.id}'},
                },
            }],
            client_reference_id=str(order.id),
            expires_at=int(time.time()) + 31 * 60,  # Stripe's minimum is 30 minutes
            success_url=f'{settings.FRONTEND_URL}/checkout?order={order.id}&stripe=success',
            cancel_url=f'{settings.FRONTEND_URL}/checkout?order={order.id}&stripe=cancelled',
        )
        return session.id, {'checkout_url': session.url}
    created = razorpay_client().order.create({
        'amount': paise, 'currency': 'INR', 'receipt': str(order.id), 'payment_capture': 1,
    })
    return created['id'], {
        'razorpay_order_id': created['id'], 'razorpay_key': settings.RAZORPAY_KEY_ID,
        'amount': paise, 'currency': 'INR',
    }


def is_paid(order, data):
    """Ask the provider, never the browser, whether this order was paid."""
    if not order.gateway_id:
        return False
    if order.payment_method == Order.Payment.CARD:
        session = stripe.checkout.Session.retrieve(order.gateway_id, api_key=settings.STRIPE_SECRET_KEY)
        return session.payment_status == 'paid'
    client = razorpay_client()
    if data.get('razorpay_signature'):
        try:
            # The id comes from our database, so a receipt for another order fails.
            client.utility.verify_payment_signature({
                'razorpay_order_id': order.gateway_id,
                'razorpay_payment_id': str(data.get('razorpay_payment_id', '')),
                'razorpay_signature': str(data['razorpay_signature']),
            })
            return True
        except razorpay.errors.SignatureVerificationError:
            return False
    return client.order.fetch(order.gateway_id)['status'] == 'paid'
