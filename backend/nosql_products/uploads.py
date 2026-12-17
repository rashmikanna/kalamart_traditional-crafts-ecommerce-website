from cloudinary.uploader import upload
from django.conf import settings
from rest_framework.exceptions import APIException, ValidationError

IMAGE_TYPES = {'image/jpeg', 'image/png', 'image/webp'}
MAX_IMAGE_BYTES = 5 * 1024 * 1024


class UploadsUnavailable(APIException):
    status_code = 503
    default_detail = 'Image uploads are not available right now.'


def upload_image_file(file):
    """Check one image, send it to Cloudinary and return its URL."""
    if file.content_type not in IMAGE_TYPES:
        raise ValidationError({'error': 'Only JPG, PNG or WebP images are allowed.'})
    if file.size > MAX_IMAGE_BYTES:
        raise ValidationError({'error': 'Images must be 5 MB or smaller.'})
    if not settings.CLOUDINARY_ENABLED:
        raise UploadsUnavailable()
    try:
        return upload(file, resource_type='image')['secure_url']
    except Exception as exc:
        raise UploadsUnavailable() from exc
