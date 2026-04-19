from django.contrib import admin
from django.db import connection
from django.http import HttpRequest, HttpResponse
from django.template.response import TemplateResponse
from django.urls import path
from django.utils import timezone
from types import MethodType

from .models import Gift, LeaderboardWeekly, ReferralReward, SpinResult, TonPayment, Transaction, User


def dashboard_view(request: HttpRequest) -> HttpResponse:
    now = timezone.now()
    with connection.cursor() as cursor:
        cursor.execute("SELECT COUNT(*) FROM users")
        total_users = cursor.fetchone()[0]

        cursor.execute(
            """
            SELECT COUNT(DISTINCT user_id)
            FROM spin_results
            WHERE created_at >= %s
            """,
            [now - timezone.timedelta(hours=24)],
        )
        active_users = cursor.fetchone()[0]

        cursor.execute(
            """
            SELECT COUNT(*)
            FROM spin_results
            WHERE created_at::date = %s
            """,
            [now.date()],
        )
        total_spins_today = cursor.fetchone()[0]

        cursor.execute("SELECT COALESCE(SUM(coin_balance), 0) FROM users")
        total_coins = cursor.fetchone()[0]

        cursor.execute(
            """
            SELECT prize_type, COUNT(*)
            FROM gifts
            WHERE won_at::date = %s
            GROUP BY prize_type
            ORDER BY prize_type
            """,
            [now.date()],
        )
        prize_distribution_rows = cursor.fetchall()

        cursor.execute(
            """
            SELECT COALESCE(SUM(amount_ton), 0)
            FROM ton_payments
            WHERE status = 'confirmed'
            """
        )
        revenue_ton = cursor.fetchone()[0]

    context = {
        **admin.site.each_context(request),
        "title": "Tondraw Dashboard",
        "total_users": total_users,
        "active_users": active_users,
        "total_spins_today": total_spins_today,
        "total_coins": total_coins,
        "revenue_ton": revenue_ton,
        "prize_distribution_labels": [row[0] for row in prize_distribution_rows],
        "prize_distribution_values": [row[1] for row in prize_distribution_rows],
    }
    return TemplateResponse(request, "admin/dashboard.html", context)


original_get_urls = admin.site.get_urls


def custom_admin_urls(self):
    return [path("dashboard/", self.admin_view(dashboard_view), name="tondraw-dashboard"), *original_get_urls()]


admin.site.get_urls = MethodType(custom_admin_urls, admin.site)


@admin.register(User)
class UserAdmin(admin.ModelAdmin):
    list_display = ["telegram_id", "username", "coin_balance", "free_spins", "vip_tier", "created_at"]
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


@admin.register(ReferralReward)
class ReferralRewardAdmin(admin.ModelAdmin):
    list_display = ["referrer_id", "referred_id", "coins_awarded", "created_at"]


@admin.register(LeaderboardWeekly)
class LeaderboardWeeklyAdmin(admin.ModelAdmin):
    list_display = ["user_id", "week_start", "coins_won", "spin_count"]
