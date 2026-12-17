# nosql_crafts/views.py

from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from nosql_crafts.models_nosql import Craft

@api_view(['GET'])
@permission_classes([AllowAny])
def craft_list(request):
    """
    GET /api/crafts/
    Returns a list of all crafts (id, slug, name, region, hero_image, excerpt).
    """
    crafts = Craft.objects.order_by('name')
    data = []
    for c in crafts:
        data.append({
            'id': str(c.id),
            'slug': c.slug,
            'name': c.name,
            'region': c.region,
            'hero_image': c.hero_image,
            'excerpt': c.content.split('\n\n')[0][:220],
        })
    return Response(data)

@api_view(['GET'])
@permission_classes([AllowAny])
def craft_detail(request, slug):
    """
    GET /api/crafts/<slug>/
    Returns full details for a single craft identified by its slug.
    """
    try:
        craft = Craft.objects.get(slug=slug)
    except Craft.DoesNotExist:
        return Response(
            {'detail': 'Craft not found.'},
            status=status.HTTP_404_NOT_FOUND
        )

    data = {
        'id': str(craft.id),
        'slug': craft.slug,
        'name': craft.name,
        'region': craft.region,
        'hero_image': craft.hero_image,
        'gallery': craft.gallery,
        'content': craft.content,
    }
    return Response(data)
