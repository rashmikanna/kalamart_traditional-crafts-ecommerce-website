from django.conf import settings
from django.contrib.auth.models import User
from django.core.management.base import BaseCommand, CommandError

from nosql_crafts.models_nosql import Craft
from nosql_products.models_nosql import Category, Product
from seller_panel.models import SellerProfile

PASSWORD = 'Kala@12345'

CATEGORIES = {
    'Handlooms': 'Traditional handwoven fabrics and garments.',
    'Metal Crafts': 'Metal handicrafts from Telangana.',
    'Textile & Embroidery': 'Embroidered fabrics and textile crafts.',
    'Paintings & Art': 'Hand-painted artworks and scrolls.',
    'Home Decor': 'Decorative items for the home.',
    'Silver Crafts': 'Finely crafted silver items.',
}

# name, region, how it is made, how to look after it
CRAFTS = [
    ('Bidri Crafts', 'Bidar, Karnataka and Hyderabad, Telangana',
     'Artisans carve a design into a zinc and copper alloy, hammer fine silver wire into the grooves, then '
     'darken the metal with a special soil paste. The silver stays bright against the black.',
     'Keep it dry and wipe it with a soft cloth.'),
    ('Banjara Needle Crafts', 'Banjara (Lambadi) communities, Telangana',
     'Bright thread is worked by hand into squares, triangles and diamonds on sturdy cloth, with small '
     'mirrors, beads and shells stitched in.',
     'Hand-wash separately in cold water and dry in the shade.'),
    ('Dokra Metal Crafts', 'Adilabad, Telangana',
     'Dokra uses lost-wax casting. A wax model is covered in clay and heated until the wax runs out, then '
     'molten metal takes its place. The mould is broken each time, so no two pieces are the same.',
     'Dust regularly and keep away from water.'),
    ('Pembarthi Brass', 'Pembarthi, Jangaon district, Telangana',
     'Brass sheets are beaten, shaped and engraved by hand into temple pieces, lamps and wall art.',
     'Polish with a brass cleaner and a soft cloth.'),
    ('Pochampally Handlooms', 'Bhoodan Pochampally, Telangana',
     'This is ikat weaving: the yarn is tied and dyed before it reaches the loom, so the geometric pattern '
     'appears as the cloth is woven.',
     'Dry-clean silk. Wash cotton by hand in cold water.'),
    ('Gadwal Handlooms', 'Gadwal, Telangana',
     'Gadwal sarees join a light cotton body to a silk border and pallu with rich zari work.',
     'Dry-clean and store folded in cotton cloth.'),
    ('Narayanpet Handlooms', 'Narayanpet, Telangana',
     'Narayanpet sarees are known for their checks and contrasting temple borders.',
     'Wash by hand in cold water with a mild detergent.'),
    ('Cheriyal Scroll Paintings', 'Cheriyal, Telangana',
     'Storytellers once carried these scrolls from village to village. Scenes from epics and rural life are '
     'painted on prepared cloth, usually on a red background.',
     'Frame behind glass and keep out of direct sunlight.'),
    ('Nirmal Art', 'Nirmal, Telangana',
     'Light wood is carved, smoothed and painted with flowers, birds and scenes from the epics.',
     'Wipe with a dry cloth.'),
    ('Lacquer Ware', 'Telangana',
     'Wooden boxes and toys are turned on a lathe and coated with layers of coloured lacquer.',
     'Wipe with a dry cloth and keep away from heat.'),
    ('Karimnagar Silver Filigrees', 'Karimnagar, Telangana',
     'Very thin silver wires are twisted, curled and soldered into lace-like boxes, trays and jewellery.',
     'Store in an airtight pouch and polish gently.'),
    ('Durries of Warangal', 'Warangal, Telangana',
     'These flat-woven cotton rugs carry bold geometric patterns and can be used on both sides.',
     'Vacuum gently and air in the shade.'),
]

PHOTOS = 'https://res.cloudinary.com/dus8mpxbe/image/upload/'

# name, description, price, stock, category, craft, photo
PRODUCTS = [
    ('Gadwal Cotton Saree', 'Classic cotton saree with a Gadwal zari border', 1600, 25, 'Handlooms', 'Gadwal Handlooms', 'v1746130646/bdhl5z73exttiz1btiyx.jpg'),
    ('Black Narayanpet Handloom Cotton Saree', 'Handloom cotton saree in the Narayanpet style', 3000, 10, 'Handlooms', 'Narayanpet Handlooms', 'v1748448209/q8skket27yssvlpb92zj.jpg'),
    ('Peacock Figurine', 'Silver filigree peacock with enamel details', 1500, 20, 'Silver Crafts', 'Karimnagar Silver Filigrees', 'v1745336270/st6hko5osurguv71zfxj.jpg'),
    ('Dokra Owl Brass Tabletop', 'Handmade Dokra owl for a desk or shelf', 999, 30, 'Metal Crafts', 'Dokra Metal Crafts', 'v1748429608/uqaukbdrallgwb6xt3gw.webp'),
    ('Brass Cow and Calf Statue', 'Brass statue of a cow with her calf', 4300, 8, 'Metal Crafts', 'Pembarthi Brass', 'v1751649423/pbdezpcrfavyfe1twcyd.jpg'),
    ('Bidri Vase', 'Bidriware vase with silver inlay', 1200, 15, 'Metal Crafts', 'Bidri Crafts', 'v1745490585/cmj6prl8vaxql3nceuee.jpg'),
    ('Banjara Skirt', 'Bright skirt with Banjara embroidery', 700, 25, 'Textile & Embroidery', 'Banjara Needle Crafts', 'v1745337540/cxungrll3rhhyxkadeoq.jpg'),
    ('Banjara Pouch', 'Small pouch with Banjara embroidery', 250, 60, 'Textile & Embroidery', 'Banjara Needle Crafts', 'v1746131850/b4zfnb4rf7ybf6qof6lh.jpg'),
    ('Nirmal Tray', 'Hand-painted Nirmal tray', 1500, 25, 'Paintings & Art', 'Nirmal Art', 'v1745337697/zqhktjvjlfci38jk8asa.webp'),
    ('Lacquer Jewelry Box', 'Lacquer ware box for jewellery and trinkets', 550, 30, 'Home Decor', 'Lacquer Ware', 'v1746132396/t1vigttr83dnn0ifny6y.jpg'),
    ('Lacquer Bangle Box', 'Lacquer ware box for bangles', 300, 30, 'Home Decor', 'Lacquer Ware', 'v1745337793/v4jyqh26nodx5rydpvxs.jpg'),
    ('Warangal Cotton Rug', 'Durable handwoven cotton durrie', 1900, 20, 'Home Decor', 'Durries of Warangal', 'v1746132203/uzcndip7khibwlhqq36q.webp'),
    ('Handwoven Warangal Rug', 'Handwoven rug from the Warangal tradition', 2500, 12, 'Home Decor', 'Durries of Warangal', 'v1745337618/xokft85vxz9nyckjntbr.webp'),
    ('Small Silver Filigree bowl', 'Small bowl in Karimnagar silver filigree', 16000, 5, 'Silver Crafts', 'Karimnagar Silver Filigrees', 'v1751829190/eqmcchsqdtovwp9p5hc9.jpg'),
]


class Command(BaseCommand):
    help = 'Add sample crafts, products and demo accounts for local use. Safe to run twice.'

    def handle(self, *args, **options):
        if not settings.DEBUG:
            raise CommandError('seed_demo creates accounts with a public password, so it only runs with DEBUG=True.')

        for name, description in CATEGORIES.items():
            Category.objects(name=name).first() or Category(name=name, description=description).save()
        for name, region, making, care in CRAFTS:
            if not Craft.objects(name=name).first():
                Craft(name=name, region=region, content=f'{making}\n\n## Care\n\n{care}').save()

        self.user('demo_buyer')
        seller = self.user('demo_seller')
        if not SellerProfile.objects.filter(user=seller).exists():
            SellerProfile.objects.create(
                user=seller, shop_name='Demo Crafts', craft_category='Mixed', district='Hyderabad',
                village='Demo', govt_id_type='DEMO', govt_id_number='DEMO',
                bank_account_no='000000000', bank_ifsc='DEMO0000000', approved=True)

        for name, description, price, stock, category, craft, photo in PRODUCTS:
            if not Product.objects(name=name, owner=str(seller.id)).first():
                Product(
                    name=name, description=description, price=price, stock=stock, owner=str(seller.id),
                    category=Category.objects.get(name=category), craft=Craft.objects.get(name=craft),
                    tags=[craft], images=[PHOTOS + photo]).save()

        self.stdout.write(f'Ready. Log in as demo_buyer or demo_seller, password {PASSWORD}')

    def user(self, username):
        user, created = User.objects.get_or_create(username=username, defaults={'email': f'{username}@example.com'})
        if created:
            user.set_password(PASSWORD)
            user.save()
        return user
