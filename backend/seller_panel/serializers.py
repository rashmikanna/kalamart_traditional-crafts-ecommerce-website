from rest_framework import serializers

from .models import SellerProfile


class SellerProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = SellerProfile
        fields = [
            'shop_name', 'craft_category', 'district', 'village',
            'govt_id_type', 'govt_id_number', 'id_document',
            'bank_account_no', 'bank_ifsc',
        ]
        # ID and bank details go in, and are never sent back out.
        extra_kwargs = {f: {'write_only': True} for f in (
            'govt_id_number', 'id_document', 'bank_account_no', 'bank_ifsc')}
