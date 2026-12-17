from datetime import datetime, timezone

from mongoengine import (
    BooleanField, DateTimeField, DictField, Document, FloatField, IntField,
    ListField, ReferenceField, StringField,
)

from nosql_crafts.models_nosql import Craft


def now():
    return datetime.now(timezone.utc)


class Category(Document):
    name = StringField(required=True, unique=True)
    description = StringField()

    meta = {'collection': 'categories', 'ordering': ['name']}


class Product(Document):
    name = StringField(required=True)
    owner = StringField(required=True)  # id of the seller's Django user
    description = StringField()
    price = FloatField(required=True, min_value=0)
    stock = IntField(default=0)  # kept >= 0 by the serializer and orders.services.reserve
    category = ReferenceField(Category)
    craft = ReferenceField(Craft)
    images = ListField(StringField())
    spin_frames = ListField(StringField())
    tags = ListField(StringField())
    available = BooleanField(default=True)
    specifications = DictField()
    created_at = DateTimeField(default=now)

    meta = {
        'collection': 'products',
        'indexes': ['name', 'price', 'tags', 'available', 'category', 'owner'],
    }
