from datetime import datetime, timezone

from mongoengine import BooleanField, DateTimeField, Document, StringField


class UserNotification(Document):
    user_id = StringField(required=True)
    title = StringField(required=True)
    message = StringField()
    created_at = DateTimeField(default=lambda: datetime.now(timezone.utc))
    read = BooleanField(default=False)

    meta = {'collection': 'user_notifications', 'ordering': ['-created_at'], 'indexes': ['user_id']}


def notify(user_id, title, message=''):
    UserNotification(user_id=str(user_id), title=title, message=message).save()
