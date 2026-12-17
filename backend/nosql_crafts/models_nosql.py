#nosql_crafts models_nosql.py

from mongoengine import Document, StringField, ListField, signals
from slugify import slugify

class Craft(Document):
    name = StringField(required=True, unique=True)
    region = StringField(required=True)
    hero_image = StringField()               # banner URL
    content = StringField(required=True)  # Markdown text
    gallery = ListField(StringField())    # extra images URLs
    slug = StringField(required=True, unique=True)

    meta = {
        'collection': 'crafts',
        'ordering': ['name']
    }

    @classmethod
    def pre_save(cls, sender, document, **kwargs):
        # Auto-generate slug from name before saving
        document.slug = slugify(document.name)

# Register the pre-save signal
signals.pre_save.connect(Craft.pre_save, sender=Craft)
