import requests
from django.conf import settings


def captcha_ok(token):
    """Check a reCAPTCHA token with Google. Skipped when no key is configured."""
    if not settings.RECAPTCHA_SECRET_KEY:
        return True
    if not token:
        return False
    try:
        res = requests.post(
            'https://www.google.com/recaptcha/api/siteverify',
            data={'secret': settings.RECAPTCHA_SECRET_KEY, 'response': token},
            timeout=10,
        )
        return bool(res.json().get('success'))
    except (requests.RequestException, ValueError):
        return False
