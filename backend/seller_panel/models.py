import os
import uuid

from django.conf import settings
from django.contrib.auth.models import User
from django.core.exceptions import ValidationError
from django.core.files.storage import FileSystemStorage
from django.core.validators import FileExtensionValidator, RegexValidator
from django.db import models


def private_storage():
    return FileSystemStorage(location=settings.PRIVATE_MEDIA_ROOT)


def id_document_path(instance, filename):
    # Random name, so the original file name (often a person's name) isn't kept.
    return f'seller_ids/{uuid.uuid4().hex}{os.path.splitext(filename)[1].lower()}'


def max_5mb(file):
    if file.size > 5 * 1024 * 1024:
        raise ValidationError('The file must be 5 MB or smaller.')


class SellerProfile(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE)
    shop_name = models.CharField(max_length=100)
    craft_category = models.CharField(max_length=100)
    district = models.CharField(max_length=50)
    village = models.CharField(max_length=100)
    govt_id_type = models.CharField(max_length=50)
    govt_id_number = models.CharField(max_length=50)
    id_document = models.FileField(
        upload_to=id_document_path, storage=private_storage,
        validators=[FileExtensionValidator(['jpg', 'jpeg', 'png', 'pdf']), max_5mb],
    )
    bank_account_no = models.CharField(
        max_length=50, validators=[RegexValidator(r'^\d{9,18}$', 'Enter a valid account number.')])
    bank_ifsc = models.CharField(
        max_length=20, validators=[RegexValidator(r'^[A-Za-z]{4}0[A-Za-z0-9]{6}$', 'Enter a valid IFSC code.')])
    approved = models.BooleanField(default=False)
    applied_at = models.DateTimeField(auto_now_add=True)

    def save(self, *args, **kwargs):
        super().save(*args, **kwargs)
        # The account only becomes a producer once an admin approves it.
        self.user.profile.role = 'producer' if self.approved else 'consumer'
        self.user.profile.save()

    def __str__(self):
        return f'{self.user.username} ({self.shop_name})'
