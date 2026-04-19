from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from ..auth import TelegramAuthContext, get_current_user
from ..database import get_db_session
from ..models import LeaderboardWeekly, User
from ..schemas import LeaderboardEntryResponse, LeaderboardResponse

router = APIRouter(prefix="/api/leaderboard", tags=["leaderboard"])


def _current_week_start() -> datetime.date:
    today = datetime.now(timezone.utc).date()
    return today - timedelta(days=today.weekday())


@router.get("/weekly", response_model=LeaderboardResponse)
async def get_weekly_leaderboard(
    auth_context: TelegramAuthContext = Depends(get_current_user),
    session: AsyncSession = Depends(get_db_session),
) -> LeaderboardResponse:
    try:
        week_start = _current_week_start()
        current_user_result = await session.execute(select(User).where(User.telegram_id == auth_context.telegram_id))
        current_user = current_user_result.scalar_one_or_none()
        rows = await session.execute(
            select(
                LeaderboardWeekly.user_id,
                LeaderboardWeekly.coins_won,
                LeaderboardWeekly.spin_count,
                User.username,
                User.first_name,
                User.vip_tier,
                func.row_number()
                .over(order_by=(LeaderboardWeekly.coins_won.desc(), LeaderboardWeekly.spin_count.desc()))
                .label("rank"),
            )
            .join(User, User.id == LeaderboardWeekly.user_id)
            .where(LeaderboardWeekly.week_start == week_start)
            .order_by(LeaderboardWeekly.coins_won.desc(), LeaderboardWeekly.spin_count.desc())
        )

        ranked_rows = rows.all()
        current_user_rank: int | None = None
        entries: list[LeaderboardEntryResponse] = []

        for row in ranked_rows:
            is_current = current_user is not None and row.user_id == current_user.id
            if is_current:
                current_user_rank = row.rank
            if row.rank <= 10:
                entries.append(
                    LeaderboardEntryResponse(
                        rank=row.rank,
                        username=row.username,
                        first_name=row.first_name,
                        coins_won=row.coins_won,
                        spin_count=row.spin_count,
                        vip_tier=row.vip_tier,
                        is_current_user=is_current,
                    )
                )

        if current_user_rank is None:
            if current_user is not None:
                for row in ranked_rows:
                    if row.user_id == current_user.id:
                        current_user_rank = row.rank
                        break

        return LeaderboardResponse(entries=entries, current_user_rank=current_user_rank)
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to load weekly leaderboard",
        ) from exc
