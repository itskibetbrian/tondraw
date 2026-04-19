from datetime import datetime
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, ConfigDict


PrizeType = Literal["coins", "free_spin", "none"]
TransactionType = Literal["spin", "purchase", "reward"]
PaymentStatus = Literal["pending", "confirmed", "failed"]


class UserBase(BaseModel):
    telegram_id: int
    username: str | None = None
    first_name: str | None = None
    last_name: str | None = None


class UserResponse(UserBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    coin_balance: int
    free_spins: int
    login_streak: int = 0
    longest_streak: int = 0
    referral_count: int = 0
    total_spins: int = 0
    vip_tier: str = "bronze"
    streak_day: int | None = None
    coins_awarded: int = 0
    next_milestone: int | None = None
    spins_to_next_tier: int = 0
    created_at: datetime
    updated_at: datetime


class SpinRequest(BaseModel):
    use_free_spin: bool = False


class SpinResponse(BaseModel):
    prize_name: str
    prize_type: PrizeType
    coins_won: int
    new_balance: int
    free_spins_remaining: int
    reel_result: list[str]
    vip_tier: str
    spins_to_next_tier: int


class GiftResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    prize_name: str
    prize_type: PrizeType
    prize_value: int
    won_at: datetime


class ShopPackage(BaseModel):
    id: str
    label: str
    coins: int
    price_ton: Decimal


class PurchaseRequest(BaseModel):
    package_id: str
    tx_hash: str


class PaymentResponse(BaseModel):
    payment_id: int
    status: PaymentStatus


class TonPaymentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    amount_ton: Decimal
    coins_purchased: int
    tx_hash: str | None
    status: PaymentStatus
    created_at: datetime


class WebhookResponse(BaseModel):
    ok: bool


class ReferralLinkResponse(BaseModel):
    link: str
    referral_count: int
    total_coins_earned: int


class LeaderboardEntryResponse(BaseModel):
    rank: int
    username: str | None
    first_name: str | None
    coins_won: int
    spin_count: int
    vip_tier: str
    is_current_user: bool = False


class LeaderboardResponse(BaseModel):
    entries: list[LeaderboardEntryResponse]
    current_user_rank: int | None = None
