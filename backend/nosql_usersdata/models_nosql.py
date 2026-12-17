from mongoengine import PULL, Document, ListField, ReferenceField, StringField

from nosql_products.models_nosql import Product


class Wishlist(Document):
    user_id = StringField(required=True, unique=True)
    # PULL: a deleted product is also removed from every wishlist.
    products = ListField(ReferenceField(Product, reverse_delete_rule=PULL))

    meta = {'collection': 'wishlists'}
