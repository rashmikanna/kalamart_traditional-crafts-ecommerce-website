from django.core.management.base import BaseCommand, CommandError
from mongoengine.connection import get_connection, get_db
from slugify import slugify

from nosql_crafts.models_nosql import Craft
from nosql_products.models_nosql import Category, Product
from seller_panel.models import SellerProfile


def links(values):
    return [v.strip() for v in values or [] if isinstance(v, str) and v.startswith('http')]


class Command(BaseCommand):
    help = ('Copy categories, crafts and products with their photos from the first version of this project '
            '(same MongoDB cluster). The old database is only read. Safe to run twice.')

    def add_arguments(self, parser):
        parser.add_argument('--from-db', default='telangana_handicrafts_db')
        parser.add_argument('--seller', default='demo_seller', help='approved seller who will own the products')

    def handle(self, *args, from_db, seller, **options):
        if from_db == get_db().name:
            raise CommandError('MONGO_DB_NAME is the old database. Set it to a new name, such as kalamart.')
        profile = SellerProfile.objects.filter(user__username=seller, approved=True).first()
        if not profile:
            raise CommandError(f'No approved seller called {seller}. Run seed_demo first.')
        old = get_connection()[from_db]
        if not old.products.count_documents({}):
            raise CommandError(f'No products found in {from_db}. Check MONGO_URI points to the old cluster.')

        categories, crafts = {}, {}
        for doc in old.categories.find():
            categories[doc['_id']] = (Category.objects(name=doc['name']).first() or Category(
                name=doc['name'], description=doc.get('description') or '').save())
        for doc in old.crafts.find():
            craft = Craft.objects(slug=slugify(doc['name'])).first() or Craft(name=doc['name'])
            craft.region = doc.get('region') or 'Telangana'
            craft.content = doc.get('content') or craft.content or doc['name']
            craft.hero_image = doc.get('hero_image')
            craft.gallery = links(doc.get('gallery'))
            crafts[doc['_id']] = craft.save()

        owner, done, skipped = str(profile.user_id), 0, 0
        for doc in old.products.find():
            category = categories.get(doc.get('category'))
            if not doc.get('name') or not doc.get('price') or not category:
                skipped += 1
                continue
            # Same name in different capitals means the same product. Keep one.
            name = doc['name'].strip()
            product, *copies = list(Product.objects(name__iexact=name, owner=owner)) or [Product(owner=owner)]
            for copy in copies:
                copy.delete()
            product.name = name
            product.description = doc.get('description') or ''
            product.price = round(float(doc['price']), 2)
            product.stock = max(int(doc.get('stock') or 0), 0)
            product.category = category
            craft = doc.get('craft')
            product.craft = crafts.get(craft) if not isinstance(craft, list) else None
            product.images = links(doc.get('images'))
            product.spin_frames = links(doc.get('spin_frames'))
            product.tags = [t for t in doc.get('tags') or [] if t]
            product.specifications = {k.strip(): str(v) for k, v in (doc.get('specifications') or {}).items() if v}
            product.available = doc.get('available', True)
            product.save()
            done += 1
        self.stdout.write(f'Imported {done} products and {len(crafts)} crafts. Skipped {skipped} incomplete.')
