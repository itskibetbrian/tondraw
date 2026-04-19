import asyncio
import os
import time
from datetime import datetime, timedelta, timezone

import httpx
from celery import shared_task
from sqlalchemy import distinct, select

from fastapi_app.database import AsyncSessionLocal
from fastapi_app.models import LeaderboardWeekly, SpinResult, TonPayment, Transaction, User


def _ton_center_headers() -> dict[str, str]:
    api_key = os.getenv("TON_CENTER_API_KEY", "")
    return {"X-API-Key": api_key} if api_key else {}


async def _mark_payment_failed(payment_id: int) -> None:
    async with AsyncSessionLocal() as session:
        async with session.begin():
            payment = await session.get(TonPayment, payment_id, with_for_update=True)
            if payment is not None and payment.status == "pending":
                payment.status = "failed"


async def _confirm_payment(payment_id: int, tx_hash: str) -> None:
    async with AsyncSessionLocal() as session:
        async with session.begin():
            payment = await session.get(TonPayment, payment_id, with_for_update=True)
            if payment is None:
                return
            if payment.status == "confirmed":
                return

            user = await session.get(User, payment.user_id, with_for_update=True)
            if user is None:
                payment.status = "failed"
                return

            payment.status = "confirmed"
            payment.tx_hash = tx_hash
            user.coin_balance += payment.coins_purchased
            session.add(
                Transaction(
                    user_id=user.id,
                    transaction_type="purchase",
                    amount=payment.coins_purchased,
                    description=f"Confirmed TON payment {tx_hash}",
                )
            )


async def _send_daily_bonus_async() -> int:
    cutoff = datetime.now(timezone.utc) - timedelta(days=7)

    async with AsyncSessionLocal() as session:
        async with session.begin():
            result = await session.execute(
                select(distinct(SpinResult.user_id)).where(SpinResult.created_at >= cutoff)
            )
            user_ids = [row[0] for row in result.all()]

            if not user_ids:
                return 0

            users_result = await session.execute(select(User).where(User.id.in_(user_ids)).with_for_update())
            users = users_result.scalars().all()

            for user in users:
                user.coin_balance += 10
                session.add(
                    Transaction(
                        user_id=user.id,
                        transaction_type="reward",
                        amount=10,
                        description="Daily active player bonus",
                    )
                )

            return len(users)


@shared_task(name="celery_app.tasks.confirm_ton_payment")
def confirm_ton_payment(payment_id: int, tx_hash: str) -> None:
    endpoint = "https://toncenter.com/api/v2/getTransaction"

    with httpx.Client(timeout=10.0, headers=_ton_center_headers()) as client:
        for _attempt in range(12):
            try:
                response = client.get(endpoint, params={"hash": tx_hash})
                response.raise_for_status()
                data = response.json()
                if data.get("ok") and data.get("result"):
                    asyncio.run(_confirm_payment(payment_id, tx_hash))
                    return
            except httpx.HTTPError:
                pass
            time.sleep(10)

    asyncio.run(_mark_payment_failed(payment_id))


@shared_task(name="celery_app.tasks.send_daily_bonus")
def send_daily_bonus() -> int:
    return asyncio.run(_send_daily_bonus_async())


async def _reset_weekly_leaderboard_async() -> int:
    today = datetime.now(timezone.utc).date()
    current_week_start = today - timedelta(days=today.weekday())
    target_week = current_week_start - timedelta(days=7)
    rewards = [500, 250, 100]

    async with AsyncSessionLocal() as session:
        async with session.begin():
            result = await session.execute(
                select(LeaderboardWeekly)
                .where(LeaderboardWeekly.week_start == target_week)
                .order_by(LeaderboardWeekly.coins_won.desc(), LeaderboardWeekly.spin_count.desc())
                .limit(3)
            )
            winners = result.scalars().all()

            for reward, winner in zip(rewards, winners):
                user = await session.get(User, winner.user_id, with_for_update=True)
                if user is None:
                    continue
                user.coin_balance += reward
                session.add(
                    Transaction(
                        user_id=user.id,
                        transaction_type="reward",
                        amount=reward,
                        description=f"Weekly leaderboard bonus for week starting {target_week.isoformat()}",
                    )
                )
            return len(winners)


@shared_task(name="celery_app.tasks.reset_weekly_leaderboard")
def reset_weekly_leaderboard() -> int:
    return asyncio.run(_reset_weekly_leaderboard_async())
