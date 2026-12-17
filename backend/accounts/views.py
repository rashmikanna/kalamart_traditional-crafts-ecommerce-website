from django.conf import settings
from django.contrib.auth.models import User
from django.contrib.auth.password_validation import validate_password
from django.contrib.auth.tokens import PasswordResetTokenGenerator
from django.core.exceptions import ValidationError
from django.core.mail import send_mail
from django.core.validators import validate_email
from django.db import transaction
from django.template.loader import render_to_string
from django.utils.encoding import force_bytes, force_str
from django.utils.http import urlsafe_base64_decode, urlsafe_base64_encode
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.views import TokenObtainPairView

from .captcha import captcha_ok


class ActivationTokenGenerator(PasswordResetTokenGenerator):
    """Includes is_active, so a link stops working once it has been used."""
    key_salt = 'accounts.activation'

    def _make_hash_value(self, user, timestamp):
        return f'{super()._make_hash_value(user, timestamp)}{user.is_active}'


activation_tokens = ActivationTokenGenerator()


class SignupView(APIView):
    permission_classes = [AllowAny]
    throttle_scope = 'signup'

    def post(self, request):
        if settings.DEMO_MODE:
            return Response({'error': 'New accounts are switched off in this demo. Please use the demo account.'}, status=403)
        username = str(request.data.get('username') or '').strip()
        email = str(request.data.get('email') or '').strip()
        password = str(request.data.get('password') or '')

        if not username or not password or not email:
            return Response({'error': 'All fields are required.'}, status=400)
        if not captcha_ok(request.data.get('recaptcha')):
            return Response({'error': 'reCAPTCHA verification failed.'}, status=400)

        user = User(username=username, email=email, is_active=False)
        try:
            validate_email(email)
            user.username_validator(username)
        except ValidationError as e:
            return Response({'error': ' '.join(e.messages)}, status=400)
        if len(username) > 150 or len(email) > 254:
            return Response({'error': 'Username or email is too long.'}, status=400)
        if User.objects.filter(username__iexact=username).exists():
            return Response({'error': 'Username already exists.'}, status=400)
        if User.objects.filter(email__iexact=email).exists():
            return Response({'error': 'An account with this email already exists.'}, status=400)
        try:
            validate_password(password, user)
        except ValidationError as e:
            return Response({'password_errors': e.messages}, status=400)

        user.set_password(password)
        try:
            # If the email can't be sent, the account is rolled back so the
            # person can simply try again.
            with transaction.atomic():
                user.save()
                self.send_activation(user)
        except OSError:
            return Response({'error': 'Could not send the verification email. Please try again.'}, status=503)
        return Response({'message': 'Account created. Please check your email to verify it.'}, status=201)

    def send_activation(self, user):
        uid = urlsafe_base64_encode(force_bytes(user.pk))
        link = f'{settings.FRONTEND_URL}/verify/{uid}/{activation_tokens.make_token(user)}/'
        body = render_to_string('email_verification.txt', {'user': user, 'activation_link': link})
        send_mail('[KalaMart] Activate your account', body, settings.DEFAULT_FROM_EMAIL, [user.email])


class ActivateView(APIView):
    permission_classes = [AllowAny]

    def get(self, request, uidb64, token):
        try:
            user = User.objects.get(pk=force_str(urlsafe_base64_decode(uidb64)))
        except (User.DoesNotExist, ValueError, OverflowError):
            user = None
        if user and activation_tokens.check_token(user, token):
            user.is_active = True
            user.save(update_fields=['is_active'])
            return Response({'message': 'Account activated. You can now log in.'})
        return Response({'error': 'This activation link is invalid, used or expired.'}, status=400)


class LoginView(TokenObtainPairView):
    throttle_scope = 'login'

    def post(self, request, *args, **kwargs):
        if not captcha_ok(request.data.get('recaptcha')):
            return Response({'detail': 'reCAPTCHA verification failed.'}, status=400)
        return super().post(request, *args, **kwargs)
