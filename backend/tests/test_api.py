import hashlib
import hmac
import re
import shutil
import tempfile
from datetime import timedelta
from types import SimpleNamespace
from unittest.mock import patch

from django.contrib.auth.models import User
from django.core import mail
from django.core.files.storage import FileSystemStorage
from django.core.files.uploadedfile import SimpleUploadedFile
from django.core.management import call_command
from django.test import override_settings
from django.utils import timezone
from mongoengine.connection import get_connection, get_db
from rest_framework.test import APIClient, APITestCase

from nosql_crafts.models_nosql import Craft
from nosql_products.models_nosql import Category, Product
from orders.models import Order
from seller_panel.models import SellerProfile

PASSWORD = 'Testing@123'


class KalaMartTestCase(APITestCase):
    def setUp(self):
        for name in get_db().list_collection_names():
            get_db()[name].delete_many({})
        self.buyer = User.objects.create_user('buyer', 'buyer@example.com', PASSWORD)
        self.other = User.objects.create_user('other', 'other@example.com', PASSWORD)
        self.seller = self.make_seller('seller')
        self.rival = self.make_seller('rival')
        self.category = Category(name='Handlooms').save()
        self.craft = Craft(name='Gadwal Handlooms', region='Gadwal', content='Story').save()
        self.product = self.make_product()

    def make_seller(self, username, approved=True):
        user = User.objects.create_user(username, f'{username}@example.com', PASSWORD)
        SellerProfile.objects.create(user=user, shop_name=username, approved=approved)
        return user

    def make_product(self, owner=None, **kwargs):
        data = {'name': 'Saree', 'price': 1600, 'stock': 2, 'category': self.category, 'craft': self.craft, **kwargs}
        return Product(owner=str((owner or self.seller).id), **data).save()

    def as_(self, user):
        client = APIClient()
        token = self.client.post('/api/token/', {'username': user.username, 'password': PASSWORD}, format='json')
        client.credentials(HTTP_AUTHORIZATION=f'Bearer {token.data["access"]}')
        return client

    def payload(self, **kwargs):
        return {'name': 'Dupatta', 'price': 900, 'stock': 3, 'category': str(self.category.id),
                'craft': self.craft.slug, **kwargs}

    def cart(self, quantity=1, method='COD', **item):
        return {'shipping_address': '1 Test Street', 'payment_method': method,
                'items': [{'product_id': str(self.product.id), 'quantity': quantity, **item}]}

    def stock(self):
        return Product.objects.get(id=self.product.id).stock


class AccountTests(KalaMartTestCase):
    def signup(self, **kwargs):
        data = {'username': 'newbie', 'email': 'new@example.com', 'password': PASSWORD, **kwargs}
        return self.client.post('/api/signup/', data, format='json')

    def login(self):
        return self.client.post('/api/token/', {'username': 'newbie', 'password': PASSWORD}, format='json')

    def test_signup_needs_email_verification_before_login(self):
        self.assertEqual(self.signup().status_code, 201)
        self.assertEqual(self.login().status_code, 401)
        path = re.search(r'/verify/(\S+)', mail.outbox[0].body).group(1)
        self.assertEqual(self.client.get(f'/api/activate/{path}').status_code, 200)
        self.assertEqual(self.login().status_code, 200)
        self.assertEqual(self.client.get(f'/api/activate/{path}').status_code, 400)

    def test_signup_rejects_weak_password_and_duplicates(self):
        self.assertIn('password_errors', self.signup(password='weak').data)
        self.assertEqual(self.signup(username='BUYER').status_code, 400)
        self.assertEqual(self.signup(email='BUYER@example.com').status_code, 400)

    def test_signup_is_rolled_back_when_email_fails(self):
        with patch('accounts.views.send_mail', side_effect=OSError):
            self.assertEqual(self.signup().status_code, 503)
        self.assertFalse(User.objects.filter(username='newbie').exists())

    @override_settings(RECAPTCHA_SECRET_KEY='set')
    def test_captcha_is_enforced_when_configured(self):
        self.assertEqual(self.signup().status_code, 400)
        res = self.client.post('/api/token/', {'username': 'buyer', 'password': PASSWORD}, format='json')
        self.assertEqual(res.status_code, 400)


class DemoModeTests(KalaMartTestCase):
    @override_settings(DEMO_MODE=True)
    def test_demo_takes_no_personal_details(self):
        signup = self.client.post('/api/signup/', {'username': 'a', 'email': 'a@example.com', 'password': PASSWORD}, format='json')
        self.assertEqual(signup.status_code, 403)
        self.assertEqual(self.as_(self.buyer).post('/api/seller/signup/', {}).status_code, 403)
        self.assertEqual(SellerProfile.objects.filter(user=self.buyer).count(), 0)


class ProductTests(KalaMartTestCase):
    url = '/api/products/products/'

    def test_only_approved_sellers_can_add_products(self):
        pending = self.make_seller('pending', approved=False)
        self.assertEqual(self.client.post(self.url, self.payload(), format='json').status_code, 401)
        self.assertEqual(self.as_(self.buyer).post(self.url, self.payload(), format='json').status_code, 403)
        self.assertEqual(self.as_(pending).post(self.url, self.payload(), format='json').status_code, 403)
        res = self.as_(self.seller).post(self.url, self.payload(), format='json')
        self.assertEqual(res.status_code, 201)
        self.assertEqual(res.data['category'], str(self.category.id))
        self.assertEqual(res.data['craft'], 'gadwal-handlooms')

    def test_sellers_cannot_touch_each_others_products(self):
        url = f'{self.url}{self.product.id}/'
        rival = self.as_(self.rival)
        self.assertEqual(rival.put(url, self.payload(price=1), format='json').status_code, 403)
        self.assertEqual(rival.patch(url, {'price': 1}, format='json').status_code, 403)
        self.assertEqual(rival.delete(url).status_code, 403)
        self.assertEqual(rival.post(f'{url}upload-spin-frames/').status_code, 403)
        self.assertEqual(self.as_(self.seller).patch(url, {'price': 1500}, format='json').data['price'], 1500)
        self.assertEqual(self.as_(self.seller).delete(url).status_code, 204)

    def test_bad_values_are_rejected(self):
        seller = self.as_(self.seller)
        for bad in ({'price': -5}, {'stock': -1}, {'category': 'nope'}, {'craft': 'nope'}):
            self.assertEqual(seller.post(self.url, self.payload(**bad), format='json').status_code, 400, bad)

    def test_search_filter_and_sort(self):
        self.make_product(name='Brass Lamp (small)', price=300, stock=0)
        names = lambda query: [p['name'] for p in self.client.get(f'{self.url}?{query}').data]
        self.assertEqual(names('q=saree'), ['Saree'])
        self.assertEqual(names('q=('), ['Brass Lamp (small)'])
        self.assertEqual(names('max_price=500'), ['Brass Lamp (small)'])
        self.assertEqual(names('available=true'), ['Saree'])
        self.assertEqual(names('sort=price_asc'), ['Brass Lamp (small)', 'Saree'])
        self.assertEqual(len(names('category=handloom')), 2)
        self.assertEqual(len(names('limit=1')), 1)

    def test_upload_needs_an_approved_seller_and_a_real_image_type(self):
        def send(client, kind):
            return client.post('/api/products/upload-image/', {'image': SimpleUploadedFile('a', b'x', kind)})
        self.assertEqual(send(self.client, 'image/png').status_code, 401)
        self.assertEqual(send(self.as_(self.buyer), 'image/png').status_code, 403)
        self.assertEqual(send(self.as_(self.seller), 'text/html').status_code, 400)
        with override_settings(CLOUDINARY_ENABLED=True), \
                patch('nosql_products.uploads.upload', return_value={'secure_url': 'https://x/y.png'}):
            self.assertEqual(send(self.as_(self.seller), 'image/png').data['image_url'], 'https://x/y.png')

    def test_spin_frames_are_saved(self):
        with override_settings(CLOUDINARY_ENABLED=True), \
                patch('nosql_products.uploads.upload', return_value={'secure_url': 'https://x/1.png'}):
            res = self.as_(self.seller).post(f'{self.url}{self.product.id}/upload-spin-frames/', {
                'frames': [SimpleUploadedFile('1', b'x', 'image/png'), SimpleUploadedFile('2', b'x', 'image/png')]})
        self.assertEqual(res.status_code, 200)
        self.assertEqual(len(self.client.get(f'{self.url}{self.product.id}/').data['spin_frames']), 2)

    def test_crafts(self):
        self.assertEqual(self.client.get('/api/crafts/').data[0]['slug'], 'gadwal-handlooms')
        self.assertEqual(self.client.get('/api/crafts/gadwal-handlooms/').data['content'], 'Story')
        self.assertEqual(self.client.get('/api/crafts/none/').status_code, 404)


class OrderTests(KalaMartTestCase):
    url = '/api/orders/create/'

    def test_server_sets_the_price_and_reduces_stock(self):
        data = self.cart(2, price='1.00')
        data['total_price'] = '1.00'
        res = self.as_(self.buyer).post(self.url, data, format='json')
        self.assertEqual(res.status_code, 201)
        self.assertEqual(res.data['total_price'], '3200.00')
        self.assertFalse(res.data['paid'])
        self.assertEqual(self.stock(), 0)

    def test_cannot_buy_more_than_is_in_stock(self):
        other = self.make_product(name='Rug', stock=5)
        data = self.cart(50)
        data['items'].insert(0, {'product_id': str(other.id), 'quantity': 1})
        self.assertEqual(self.as_(self.buyer).post(self.url, data, format='json').status_code, 400)
        self.assertEqual(self.stock(), 2)
        self.assertEqual(Product.objects.get(id=other.id).stock, 5)  # put back
        self.assertEqual(Order.objects.count(), 0)

    def test_invalid_carts_are_rejected(self):
        buyer = self.as_(self.buyer)
        self.assertEqual(buyer.post(self.url, self.cart(0), format='json').status_code, 400)
        self.assertEqual(buyer.post(self.url, self.cart(-3), format='json').status_code, 400)
        self.assertEqual(buyer.post(self.url, {**self.cart(), 'items': []}, format='json').status_code, 400)
        self.assertEqual(self.client.post(self.url, self.cart(), format='json').status_code, 401)

    def test_orders_are_private(self):
        pk = self.as_(self.buyer).post(self.url, self.cart(), format='json').data['id']
        self.assertEqual(self.as_(self.buyer).get(f'/api/orders/{pk}/').status_code, 200)
        self.assertEqual(self.as_(self.other).get(f'/api/orders/{pk}/').status_code, 404)
        self.assertEqual(self.as_(self.other).get('/api/orders/history/').data, [])

    def test_online_payment_is_refused_without_keys(self):
        res = self.as_(self.buyer).post(self.url, self.cart(method='Card'), format='json')
        self.assertEqual(res.status_code, 400)
        self.assertEqual([m['value'] for m in self.client.get('/api/orders/payment-methods/').data], ['COD'])

    def test_seller_sees_and_advances_only_their_own_items(self):
        rug = self.make_product(owner=self.rival, name='Rug')
        data = self.cart()
        data['items'].append({'product_id': str(rug.id), 'quantity': 1})
        self.as_(self.buyer).post(self.url, data, format='json')
        items = self.as_(self.seller).get('/api/orders/seller/').data[0]['items']
        self.assertEqual([i['product_name'] for i in items], ['Saree'])
        url = f'/api/orders/items/{items[0]["id"]}/advance/'
        self.assertEqual(self.as_(self.rival).post(url).status_code, 404)
        self.assertEqual(self.as_(self.buyer).post(url).status_code, 403)
        seller = self.as_(self.seller)
        self.assertEqual(seller.post(url).data['status'], 'Shipped')
        self.assertEqual(seller.post(url).data['status'], 'Delivered')
        self.assertEqual(seller.post(url).status_code, 400)
        titles = [n['title'] for n in self.as_(self.buyer).get('/api/notifications/').data]
        self.assertIn('Saree: shipped', titles)


@override_settings(RAZORPAY_KEY_ID='id', RAZORPAY_KEY_SECRET='secret')
class RazorpayTests(KalaMartTestCase):
    def order(self):
        with patch('razorpay.resources.order.Order.create', return_value={'id': 'order_abc'}) as create:
            res = self.as_(self.buyer).post('/api/orders/create/', self.cart(method='Razorpay'), format='json')
        self.assertEqual(create.call_args[0][0]['amount'], 160000)
        return res.data['id']

    def receipt(self, gateway_id='order_abc'):
        sig = hmac.new(b'secret', f'{gateway_id}|pay_1'.encode(), hashlib.sha256).hexdigest()
        return {'razorpay_payment_id': 'pay_1', 'razorpay_signature': sig}

    def test_only_a_genuine_signature_marks_the_order_paid(self):
        pk = self.order()
        buyer, url = self.as_(self.buyer), f'/api/orders/{pk}/confirm/'
        self.assertEqual(self.as_(self.seller).get('/api/orders/seller/').data, [])
        forged = {'razorpay_payment_id': 'pay_1', 'razorpay_signature': 'fake'}
        self.assertEqual(buyer.post(url, forged, format='json').status_code, 402)
        self.assertEqual(buyer.post(url, self.receipt('order_other'), format='json').status_code, 402)
        self.assertEqual(self.as_(self.other).post(url, self.receipt(), format='json').status_code, 404)
        res = buyer.post(url, self.receipt(), format='json')
        self.assertTrue(res.data['paid'])
        self.assertEqual(res.data['status'], 'Processing')
        self.assertEqual(len(self.as_(self.seller).get('/api/orders/seller/').data), 1)

    def test_cancelling_returns_stock_once(self):
        pk = self.order()
        self.assertEqual(self.stock(), 1)
        buyer, url = self.as_(self.buyer), f'/api/orders/{pk}/cancel/'
        self.assertEqual(buyer.post(url).status_code, 200)
        self.assertEqual(buyer.post(url).status_code, 400)
        self.assertEqual(self.stock(), 2)
        late = buyer.post(f'/api/orders/{pk}/confirm/', self.receipt(), format='json')
        self.assertEqual(late.data['status'], 'Refund due')

    def test_stock_returns_when_the_gateway_is_down(self):
        with patch('razorpay.resources.order.Order.create', side_effect=ConnectionError), self.assertLogs('orders.views'):
            res = self.as_(self.buyer).post('/api/orders/create/', self.cart(method='Razorpay'), format='json')
        self.assertEqual(res.status_code, 502)
        self.assertEqual(self.stock(), 2)

    def test_old_unpaid_orders_are_settled(self):
        pk = self.order()
        Order.objects.update(created_at=timezone.now() - timedelta(hours=1))
        with patch('razorpay.resources.order.Order.fetch', return_value={'status': 'created'}):
            call_command('release_unpaid_orders', verbosity=0)
        self.assertEqual(Order.objects.get(pk=pk).status, 'Cancelled')
        self.assertEqual(self.stock(), 2)


@override_settings(STRIPE_SECRET_KEY='sk_test_x')
class StripeTests(KalaMartTestCase):
    def test_stripe_is_asked_whether_the_order_was_paid(self):
        session = SimpleNamespace(id='cs_1', url='https://checkout.stripe.com/x', payment_status='unpaid')
        buyer = self.as_(self.buyer)
        with patch('stripe.checkout.Session.create', return_value=session) as create:
            res = buyer.post('/api/orders/create/', self.cart(method='Card'), format='json')
        self.assertEqual(create.call_args[1]['line_items'][0]['price_data']['unit_amount'], 160000)
        self.assertEqual(res.data['payment']['checkout_url'], session.url)
        url = f'/api/orders/{res.data["id"]}/confirm/'
        with patch('stripe.checkout.Session.retrieve', return_value=session):
            self.assertEqual(buyer.post(url).status_code, 402)
            session.payment_status = 'paid'
            self.assertTrue(buyer.post(url).data['paid'])


class SellerSignupTests(KalaMartTestCase):
    def setUp(self):
        super().setUp()
        folder = tempfile.mkdtemp()
        self.addCleanup(shutil.rmtree, folder)
        field = SellerProfile._meta.get_field('id_document')
        patcher = patch.object(field, 'storage', FileSystemStorage(location=folder))
        patcher.start()
        self.addCleanup(patcher.stop)

    def form(self, **kwargs):
        return {'shop_name': 'Loom', 'craft_category': 'Weaving', 'district': 'Gadwal', 'village': 'Gadwal',
                'govt_id_type': 'Voter ID', 'govt_id_number': 'TEST', 'bank_account_no': '000000000',
                'bank_ifsc': 'TEST0000000', 'id_document': SimpleUploadedFile('my name.pdf', b'%PDF'), **kwargs}

    def test_application_and_private_document(self):
        buyer = self.as_(self.buyer)
        res = buyer.post('/api/seller/signup/', self.form(approved='true'))
        self.assertEqual(res.status_code, 201, res.data)
        self.assertEqual(buyer.get('/api/seller/status/').data, {'applied': True, 'approved': False})
        self.assertEqual(buyer.post('/api/seller/signup/', self.form()).status_code, 400)

        profile = SellerProfile.objects.get(user=self.buyer)
        self.assertNotIn('my name', profile.id_document.name)
        self.assertEqual(self.client.get(f'/media/{profile.id_document.name}').status_code, 404)
        url = f'/admin/seller_panel/sellerprofile/{profile.pk}/id-document/'
        self.assertEqual(self.client.get(url).status_code, 302)  # sent to the admin login
        User.objects.create_superuser('boss', 'boss@example.com', PASSWORD)
        self.client.login(username='boss', password=PASSWORD)
        res = self.client.get(url)
        self.assertEqual(b''.join(res.streaming_content), b'%PDF')

        self.client.post('/admin/seller_panel/sellerprofile/', {
            'action': 'approve_sellers', '_selected_action': [profile.pk]})
        self.assertTrue(buyer.get('/api/seller/status/').data['approved'])

    def test_bad_files_and_numbers_are_rejected(self):
        buyer = self.as_(self.buyer)
        for bad in ({'id_document': SimpleUploadedFile('a.html', b'x')}, {'bank_ifsc': 'X'}, {'bank_account_no': 'abc'}):
            self.assertEqual(buyer.post('/api/seller/signup/', self.form(**bad)).status_code, 400)


class SmallFeatureTests(KalaMartTestCase):
    def test_wishlist(self):
        buyer, body = self.as_(self.buyer), {'product_id': str(self.product.id)}
        buyer.post('/api/usersdata/wishlist/add_product/', body, format='json')
        buyer.post('/api/usersdata/wishlist/add_product/', body, format='json')
        self.assertEqual(len(buyer.get('/api/usersdata/wishlist/').data), 1)
        self.assertEqual(self.as_(self.other).get('/api/usersdata/wishlist/').data, [])
        self.product.delete()
        self.assertEqual(buyer.get('/api/usersdata/wishlist/').data, [])

    def test_reviews(self):
        url = f'/api/products/{self.product.id}/reviews/'
        review = {'rating': 5, 'comment': 'Lovely'}
        self.assertEqual(self.client.post(url, review, format='json').status_code, 401)
        self.assertEqual(self.as_(self.seller).post(url, review, format='json').status_code, 403)
        buyer = self.as_(self.buyer)
        self.assertEqual(buyer.post(url, {**review, 'rating': 9}, format='json').status_code, 400)
        buyer.post(url, review, format='json')
        buyer.post(url, {**review, 'rating': 3}, format='json')
        self.assertEqual([r['rating'] for r in self.client.get(url).data], [3])

    def test_notifications_are_private(self):
        self.as_(self.buyer).post('/api/orders/create/', self.cart(), format='json')
        seller = self.as_(self.seller)
        self.assertEqual(len(seller.get('/api/notifications/').data), 1)
        self.assertEqual(self.as_(self.rival).get('/api/notifications/').data, [])
        self.assertEqual(self.client.get('/api/notifications/').status_code, 401)
        seller.post('/api/notifications/read/')
        self.assertTrue(seller.get('/api/notifications/').data[0]['read'])

    def test_contact_form(self):
        good = {'name': 'A', 'email': 'a@example.com', 'message': 'Hi'}
        self.assertEqual(self.client.post('/api/contact/', good, format='json').status_code, 201)
        self.assertEqual(self.client.post('/api/contact/', {'name': 'A'}, format='json').status_code, 400)

    @override_settings(DEBUG=True)
    def test_seed_can_run_twice(self):
        call_command('seed_demo', verbosity=0)
        count = Product.objects.count()
        call_command('seed_demo', verbosity=0)
        self.assertEqual(Product.objects.count(), count)

    @override_settings(DEBUG=True)
    def test_import_from_the_old_database(self):
        call_command('seed_demo', verbosity=0)
        old = get_connection()['old_db']
        for name in ('categories', 'crafts', 'products'):
            old[name].delete_many({})
        category = old.categories.insert_one({'name': 'Metal Crafts'}).inserted_id
        craft = old.crafts.insert_one({'name': 'Bidri Crafts', 'region': 'Bidar', 'content': 'Old story'}).inserted_id
        old.products.insert_many([
            {'name': 'Old Vase', 'price': 99.999, 'category': category, 'craft': craft,
             'images': ['https://x/1.jpg', {'data': 'base64'}], 'spin_frames': ['https://x/2.jpg']},
            {'name': 'Half-finished', 'images': []},
        ])
        seller = str(User.objects.get(username='demo_seller').id)
        for name in ('Old vase', 'Old Vase'):
            self.make_product(name=name)
            Product(name=name, owner=seller, price=5, category=self.category).save()
        for _ in range(2):
            call_command('import_old_products', from_db='old_db', verbosity=0)
        vase = Product.objects.get(name__iexact='Old Vase', owner=seller)
        self.assertEqual((vase.price, vase.images, vase.craft.content), (100, ['https://x/1.jpg'], 'Old story'))
        self.assertEqual(Product.objects(name='Half-finished').count(), 0)
        self.assertEqual(old.products.count_documents({}), 2)
