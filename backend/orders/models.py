from django.contrib.auth.models import User
from django.db import models


class Order(models.Model):
    class Payment(models.TextChoices):
        COD = 'COD', 'Cash on delivery'
        CARD = 'Card', 'Card (Stripe)'
        RAZORPAY = 'Razorpay', 'UPI / Netbanking / Wallet (Razorpay)'

    class Status(models.TextChoices):
        AWAITING_PAYMENT = 'Awaiting payment'
        PROCESSING = 'Processing'
        CANCELLED = 'Cancelled'
        # Money arrived after the order was cancelled and its stock released.
        REFUND_DUE = 'Refund due'

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='orders')
    created_at = models.DateTimeField(auto_now_add=True)
    shipping_address = models.CharField(max_length=500)
    payment_method = models.CharField(max_length=20, choices=Payment.choices)
    total_price = models.DecimalField(max_digits=12, decimal_places=2)
    status = models.CharField(max_length=20, choices=Status.choices)
    paid = models.BooleanField(default=False)
    # Stripe session id or Razorpay order id, set by the server.
    gateway_id = models.CharField(max_length=255, blank=True)

    def __str__(self):
        return f'Order {self.id} by {self.user.username}'


class OrderItem(models.Model):
    class Status(models.TextChoices):
        PROCESSING = 'Processing'
        SHIPPED = 'Shipped'
        DELIVERED = 'Delivered'

    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name='items')
    # Copied from the product when the order is placed, so later edits to the
    # product don't change old orders.
    product_id = models.CharField(max_length=24)
    seller_id = models.CharField(max_length=20, db_index=True)
    product_name = models.CharField(max_length=200)
    quantity = models.PositiveIntegerField()
    price = models.DecimalField(max_digits=10, decimal_places=2)
    image = models.URLField(max_length=500, blank=True)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.PROCESSING)

    def __str__(self):
        return f'{self.product_name} (x{self.quantity})'
