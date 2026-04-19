from datetime import datetime, timedelta, timezone
from time import perf_counter

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from prometheus_client import Counter, Histogram
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..auth import TelegramAuthContext, get_current_user
from ..database import get_db_session
from ..extensions import limiter
from ..game_logic import apply_vip_multiplier, build_reel_result, get_spins_to_next_tier, get_vip_tier, pick_prize
from ..models import Gift, LeaderboardWeekly, SpinResult, Transaction, User
from ..schemas import SpinRequest, SpinResponse

router = APIRouter(prefix="/api", tags=["spin"])

SPIN_COST = 5
spin_counter = Counter("tondraw_spins_total", "Total spins", ["prize_type"])
spin_latency = Histogram("tondraw_spin_duration_seconds", "Spin endpoint latency")


def _telegram_limit_key(request: Request) -> str:
    auth_context = getattr(request.state, "telegram_user", None)
    if auth_context is not None:
        return f"user:{auth_context.telegram_id}"
    return request.client.host if request.client else "anonymous"


def _current_week_start() -> datetime.date:
    today = datetime.now(timezone.utc).date()
    return today - timedelta(days=today.weekday())


@router.post("/spin", response_model=SpinResponse)
@limiter.limit("1/second", key_func=_telegram_limit_key)
async def spin_slot(
    request: Request,
    payload: SpinRequest,
    auth_context: TelegramAuthContext = Depends(get_current_user),
    session: AsyncSession = Depends(get_db_session),
) -> SpinResponse:
    started = perf_counter()
    try:
        with spin_latency.time():
            async with session.begin():
                result = await session.execute(
                    select(User).where(User.telegram_id == auth_context.telegram_id).with_for_update()
                )
                user = result.scalar_one_or_none()

                if user is None:
                    raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

                using_free_spin = payload.use_free_spin and user.free_spins > 0
                cost = 0 if using_free_spin else SPIN_COST

                if using_free_spin:
                    user.free_spins -= 1
                else:
                    if user.coin_balance < SPIN_COST:
                        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Insufficient coin balance")
                    user.coin_balance -= SPIN_COST

                user.total_spins += 1
                user.vip_tier = get_vip_tier(user.total_spins)

                prize_name, prize_type, prize_value = pick_prize()
                coins_won = 0

                if prize_type == "coins":
                    coins_won = apply_vip_multiplier(prize_value, user.vip_tier)
                    user.coin_balance += coins_won
                elif prize_type == "free_spin":
                    user.free_spins += 1

                reel_result = build_reel_result(prize_type, coins_won)

                session.add(
                    SpinResult(
                        user_id=user.id,
                        cost=cost,
                        prize_won=prize_name,
                        coins_won=coins_won,
                    )
                )

                if prize_type != "none":
                    session.add(
                        Gift(
                            user_id=user.id,
                            prize_name=prize_name,
                            prize_type=prize_type,
                            prize_value=coins_won if prize_type == "coins" else prize_value,
                        )
                    )

                session.add(
                    Transaction(
                        user_id=user.id,
                        transaction_type="spin",
                        amount=-cost,
                        description=f"Spin result: {prize_name}",
                    )
                )

                if prize_type == "coins" and coins_won > 0:
                    session.add(
                        Transaction(
                            user_id=user.id,
                            transaction_type="reward",
                            amount=coins_won,
                            description=f"Prize awarded: {prize_name}",
                        )
                    )

                week_start = _current_week_start()
                leaderboard_result = await session.execute(
                    select(LeaderboardWeekly)
                    .where(LeaderboardWeekly.user_id == user.id, LeaderboardWeekly.week_start == week_start)
                    .with_for_update()
                )
                leaderboard_row = leaderboard_result.scalar_one_or_none()
                if leaderboard_row is None:
                    leaderboard_row = LeaderboardWeekly(
                        user_id=user.id,
                        week_start=week_start,
                        coins_won=coins_won,
                        spin_count=1,
                    )
                    session.add(leaderboard_row)
                else:
                    leaderboard_row.coins_won += coins_won
                    leaderboard_row.spin_count += 1

                await session.flush()
                spin_counter.labels(prize_type=prize_type).inc()

                return SpinResponse(
                    prize_name=prize_name,
                    prize_type=prize_type,
                    coins_won=coins_won,
                    new_balance=user.coin_balance,
                    free_spins_remaining=user.free_spins,
                    reel_result=reel_result,
                    vip_tier=user.vip_tier,
                    spins_to_next_tier=get_spins_to_next_tier(user.total_spins, user.vip_tier),
                )
    except HTTPException:
        await session.rollback()
        raise
    except Exception as exc:
        await session.rollback()
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Failed to process spin") from exc
