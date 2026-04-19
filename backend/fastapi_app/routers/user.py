import os
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from ..auth import TelegramAuthContext, get_current_user
from ..database import get_db_session
from ..game_logic import get_spins_to_next_tier
from ..models import Gift, ReferralReward, Transaction, User
from ..schemas import GiftResponse, ReferralLinkResponse, UserResponse

router = APIRouter(prefix="/api/user", tags=["user"])
STREAK_REWARDS = {
    1: 10,
    2: 15,
    3: 20,
    4: 25,
    5: 30,
    6: 40,
    7: 100,
    14: 200,
    21: 300,
    30: 500,
}
STREAK_MILESTONES = [1, 2, 3, 4, 5, 6, 7, 14, 21, 30]


async def _upsert_user(
    session: AsyncSession,
    auth_context: TelegramAuthContext,
) -> User:
    result = await session.execute(select(User).where(User.telegram_id == auth_context.telegram_id))
    user = result.scalar_one_or_none()

    if user is None:
        user = User(
            telegram_id=auth_context.telegram_id,
            username=auth_context.username,
            first_name=auth_context.first_name,
            last_name=auth_context.last_name,
        )
        session.add(user)
    else:
        user.username = auth_context.username
        user.first_name = auth_context.first_name
        user.last_name = auth_context.last_name

    await session.flush()
    await session.refresh(user)
    return user


def _build_user_response(
    user: User,
    *,
    coins_awarded: int = 0,
    streak_day: int | None = None,
) -> UserResponse:
    next_milestone = next((day for day in STREAK_MILESTONES if day > user.login_streak), None)
    return UserResponse(
        id=user.id,
        telegram_id=user.telegram_id,
        username=user.username,
        first_name=user.first_name,
        last_name=user.last_name,
        coin_balance=user.coin_balance,
        free_spins=user.free_spins,
        login_streak=user.login_streak,
        longest_streak=user.longest_streak,
        referral_count=user.referral_count,
        total_spins=user.total_spins,
        vip_tier=user.vip_tier,
        streak_day=streak_day if streak_day is not None else user.login_streak,
        coins_awarded=coins_awarded,
        next_milestone=next_milestone,
        spins_to_next_tier=get_spins_to_next_tier(user.total_spins, user.vip_tier),
        created_at=user.created_at,
        updated_at=user.updated_at,
    )


@router.get("", response_model=UserResponse)
async def get_user(
    auth_context: TelegramAuthContext = Depends(get_current_user),
    session: AsyncSession = Depends(get_db_session),
) -> UserResponse:
    try:
        async with session.begin():
            user = await _upsert_user(session, auth_context)
        return _build_user_response(user)
    except HTTPException:
        raise
    except Exception as exc:
        await session.rollback()
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Failed to load user") from exc


@router.post("/upsert", response_model=UserResponse)
async def upsert_user(
    auth_context: TelegramAuthContext = Depends(get_current_user),
    session: AsyncSession = Depends(get_db_session),
) -> UserResponse:
    try:
        coins_awarded = 0
        streak_day: int | None = None
        async with session.begin():
            user = await _upsert_user(session, auth_context)
            today = datetime.now(timezone.utc).date()
            yesterday = today - timedelta(days=1)

            if user.last_login_date != today:
                if user.last_login_date == yesterday:
                    user.login_streak += 1
                else:
                    user.login_streak = 1

                user.last_login_date = today
                user.longest_streak = max(user.longest_streak, user.login_streak)
                reward_day = min(user.login_streak, 30)
                coins_awarded = STREAK_REWARDS.get(reward_day, 10)
                user.coin_balance += coins_awarded
                session.add(
                    Transaction(
                        user_id=user.id,
                        transaction_type="reward",
                        amount=coins_awarded,
                        description=f"Daily streak reward for day {user.login_streak}",
                    )
                )
                streak_day = user.login_streak

        return _build_user_response(user, coins_awarded=coins_awarded, streak_day=streak_day)
    except HTTPException:
        raise
    except Exception as exc:
        await session.rollback()
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Failed to upsert user") from exc


@router.get("/gifts", response_model=list[GiftResponse])
async def get_user_gifts(
    auth_context: TelegramAuthContext = Depends(get_current_user),
    session: AsyncSession = Depends(get_db_session),
) -> list[GiftResponse]:
    try:
        result = await session.execute(
            select(Gift)
            .join(User, Gift.user_id == User.id)
            .where(User.telegram_id == auth_context.telegram_id)
            .order_by(Gift.won_at.desc())
        )
        gifts = result.scalars().all()
        return [GiftResponse.model_validate(gift) for gift in gifts]
    except Exception as exc:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Failed to load gifts") from exc


@router.get("/referral-link", response_model=ReferralLinkResponse)
async def get_referral_link(
    auth_context: TelegramAuthContext = Depends(get_current_user),
    session: AsyncSession = Depends(get_db_session),
) -> ReferralLinkResponse:
    try:
        user_result = await session.execute(select(User).where(User.telegram_id == auth_context.telegram_id))
        user = user_result.scalar_one_or_none()
        if user is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

        total_result = await session.execute(
            select(func.coalesce(func.sum(ReferralReward.coins_awarded), 0)).where(ReferralReward.referrer_id == user.id)
        )
        total_coins_earned = int(total_result.scalar_one())
        bot_name = os.getenv("NEXT_PUBLIC_TELEGRAM_BOT_NAME", "TondrawBot")
        return ReferralLinkResponse(
            link=f"https://t.me/{bot_name}?start=ref_{user.telegram_id}",
            referral_count=user.referral_count,
            total_coins_earned=total_coins_earned,
        )
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to build referral link",
        ) from exc
