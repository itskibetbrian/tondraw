from django.db import models


class User(models.Model):
    id = models.BigAutoField(primary_key=True)
    telegram_id = models.BigIntegerField(unique=True)
    username = models.CharField(max_length=255, blank=True, null=True)
    first_name = models.CharField(max_length=255, blank=True, null=True)
    last_name = models.CharField(max_length=255, blank=True, null=True)
    coin_balance = models.IntegerField(default=100)
    free_spins = models.IntegerField(default=3)
    last_login_date = models.DateField(blank=True, null=True)
    login_streak = models.IntegerField(default=0)
    longest_streak = models.IntegerField(default=0)
    referred_by = models.BigIntegerField(blank=True, null=True)
    referral_count = models.IntegerField(default=0)
    total_spins = models.IntegerField(default=0)
    vip_tier = models.CharField(max_length=20, default="bronze")
    created_at = models.DateTimeField()
    updated_at = models.DateTimeField()

    class Meta:
        managed = False
        db_table = "users"

    def __str__(self) -> str:
        return self.username or str(self.telegram_id)


class Gift(models.Model):
    id = models.BigAutoField(primary_key=True)
    user_id = models.BigIntegerField()
    prize_name = models.CharField(max_length=255)
    prize_type = models.CharField(max_length=50)
    prize_value = models.IntegerField(default=0)
    won_at = models.DateTimeField()

    class Meta:
        managed = False
        db_table = "gifts"


class Transaction(models.Model):
    id = models.BigAutoField(primary_key=True)
    user_id = models.BigIntegerField()
    transaction_type = models.CharField(max_length=50)
    amount = models.IntegerField()
    description = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField()

    class Meta:
        managed = False
        db_table = "transactions"


class SpinResult(models.Model):
    id = models.BigAutoField(primary_key=True)
    user_id = models.BigIntegerField()
    cost = models.IntegerField(default=5)
    prize_won = models.CharField(max_length=255, blank=True, null=True)
    coins_won = models.IntegerField(default=0)
    created_at = models.DateTimeField()

    class Meta:
        managed = False
        db_table = "spin_results"


class TonPayment(models.Model):
    id = models.BigAutoField(primary_key=True)
    user_id = models.BigIntegerField()
    amount_ton = models.DecimalField(max_digits=18, decimal_places=9)
    coins_purchased = models.IntegerField()
    tx_hash = models.CharField(max_length=255, blank=True, null=True)
    status = models.CharField(max_length=20, default="pending")
    created_at = models.DateTimeField()

    class Meta:
        managed = False
        db_table = "ton_payments"


class ReferralReward(models.Model):
    id = models.BigAutoField(primary_key=True)
    referrer_id = models.BigIntegerField()
    referred_id = models.BigIntegerField()
    coins_awarded = models.IntegerField(default=50)
    created_at = models.DateTimeField()

    class Meta:
        managed = False
        db_table = "referral_rewards"


class LeaderboardWeekly(models.Model):
    id = models.BigAutoField(primary_key=True)
    user_id = models.BigIntegerField()
    week_start = models.DateField()
    coins_won = models.IntegerField(default=0)
    spin_count = models.IntegerField(default=0)

    class Meta:
        managed = False
        db_table = "leaderboard_weekly"
