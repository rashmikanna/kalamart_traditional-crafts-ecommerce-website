from django.contrib import admin
from django.http import FileResponse, Http404
from django.urls import path, reverse
from django.utils.html import format_html

from nosql_notifications.models_nosql import notify

from .models import SellerProfile


@admin.register(SellerProfile)
class SellerProfileAdmin(admin.ModelAdmin):
    list_display = ('user', 'shop_name', 'craft_category', 'district', 'approved', 'applied_at', 'view_id_document')
    list_filter = ('approved', 'craft_category', 'district')
    readonly_fields = ('view_id_document', 'applied_at')
    exclude = ('id_document',)
    actions = ['approve_sellers']

    def get_urls(self):
        return [path(
            '<int:pk>/id-document/', self.admin_site.admin_view(self.id_document_view),
            name='seller-id-document',
        )] + super().get_urls()

    def id_document_view(self, request, pk):
        """Sends the ID scan to staff only. The file has no public URL."""
        profile = SellerProfile.objects.filter(pk=pk).first()
        if not profile or not profile.id_document or not self.has_view_permission(request, profile):
            raise Http404
        return FileResponse(profile.id_document.open('rb'), as_attachment=True)

    @admin.display(description='ID document')
    def view_id_document(self, obj):
        if not obj.pk or not obj.id_document:
            return 'No document'
        return format_html('<a href="{}">Download</a>', reverse('admin:seller-id-document', args=[obj.pk]))

    def save_model(self, request, obj, form, change):
        super().save_model(request, obj, form, change)
        if obj.approved and 'approved' in form.changed_data:
            notify(obj.user_id, 'Seller account approved', 'You can now add products to KalaMart.')

    @admin.action(description='Approve selected artisans', permissions=['change'])
    def approve_sellers(self, request, queryset):
        for profile in queryset.filter(approved=False):
            profile.approved = True
            profile.save()
            notify(profile.user_id, 'Seller account approved', 'You can now add products to KalaMart.')
