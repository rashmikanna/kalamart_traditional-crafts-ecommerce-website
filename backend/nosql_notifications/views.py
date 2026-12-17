from rest_framework.decorators import api_view
from rest_framework.response import Response

from .models_nosql import UserNotification


@api_view(['GET'])
def my_notifications(request):
    items = UserNotification.objects(user_id=str(request.user.id)).limit(50)
    return Response([{
        'id': str(n.id), 'title': n.title, 'message': n.message,
        'read': n.read, 'created_at': n.created_at,
    } for n in items])


@api_view(['POST'])
def mark_all_read(request):
    UserNotification.objects(user_id=str(request.user.id), read=False).update(set__read=True)
    return Response({'message': 'Done.'})
