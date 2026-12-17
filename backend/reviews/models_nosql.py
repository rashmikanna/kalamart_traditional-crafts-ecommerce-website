from datetime import datetime, timezone

from mongoengine import DateTimeField, Document, IntField, StringField


class Review(Document):
    product_id = StringField(required=True)
    user = StringField(required=True)  # username
    rating = IntField(required=True, min_value=1, max_value=5)
    comment = StringField(required=True, max_length=1000)
    created_at = DateTimeField(default=lambda: datetime.now(timezone.utc))

    meta = {'collection': 'reviews', 'ordering': ['-created_at'], 'indexes': ['product_id']}
