from datetime import timedelta

from django.core.management.base import BaseCommand
from django.utils import timezone

from orders import gateways
from orders.models import Order
from orders.services import cancel_unpaid, mark_paid


class Command(BaseCommand):
    help = 'Settle online orders left unpaid for over 45 minutes. Run it every few minutes.'

    def handle(self, *args, **options):
        cutoff = timezone.now() - timedelta(minutes=45)
        stale = Order.objects.filter(status=Order.Status.AWAITING_PAYMENT, created_at__lt=cutoff)
        paid = cancelled = 0
        for order in stale:
            try:
                # Someone may have paid and closed the tab before we heard about it.
                was_paid = gateways.is_paid(order, {})
            except Exception as exc:
                self.stderr.write(f'Order {order.pk}: could not check payment ({type(exc).__name__}), skipped.')
                continue
            if was_paid:
                mark_paid(order.pk)
                paid += 1
            else:
                cancelled += cancel_unpaid(order.pk)
        self.stdout.write(f'{paid} order(s) marked paid, {cancelled} cancelled.')
