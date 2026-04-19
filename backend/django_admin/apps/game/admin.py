from django.contrib import admin

from .models import Gift, SpinResult, TonPayment, Transaction, User


@admin.register(User)
class UserAdmin(admin.ModelAdmin):
    list_display = ["telegram_id", "username", "coin_balance", "free_spins", "created_at"]
    search_fields = ["telegram_id", "username"]


@admin.register(Gift)
class GiftAdmin(admin.ModelAdmin):
    list_display = ["user_id", "prize_name", "prize_type", "prize_value", "won_at"]


@admin.register(Transaction)
class TransactionAdmin(admin.ModelAdmin):
    list_display = ["user_id", "transaction_type", "amount", "created_at"]


@admin.register(SpinResult)
class SpinResultAdmin(admin.ModelAdmin):
    list_display = ["user_id", "cost", "prize_won", "coins_won", "created_at"]


@admin.register(TonPayment)
class TonPaymentAdmin(admin.ModelAdmin):
    list_display = ["user_id", "amount_ton", "coins_purchased", "status", "created_at"]
    list_filter = ["status"]

