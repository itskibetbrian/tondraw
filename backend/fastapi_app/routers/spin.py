from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..auth import TelegramAuthContext, get_current_user
from ..database import get_db_session
from ..game_logic import pick_prize
from ..models import Gift, SpinResult, Transaction, User
from ..schemas import SpinRequest, SpinResponse

router = APIRouter(prefix="/api", tags=["spin"])

SPIN_COST = 5


@router.post("/spin", response_model=SpinResponse)
async def spin_slot(
    payload: SpinRequest,
    auth_context: TelegramAuthContext = Depends(get_current_user),
    session: AsyncSession = Depends(get_db_session),
) -> SpinResponse:
    try:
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

            prize_name, prize_type, prize_value = pick_prize()
            coins_won = 0

            if prize_type == "coins":
                user.coin_balance += prize_value
                coins_won = prize_value
            elif prize_type == "free_spin":
                user.free_spins += 1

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
                        prize_value=prize_value,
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

            await session.flush()

            return SpinResponse(
                prize_name=prize_name,
                prize_type=prize_type,
                coins_won=coins_won,
                new_balance=user.coin_balance,
                free_spins_remaining=user.free_spins,
            )
    except HTTPException:
        await session.rollback()
        raise
    except Exception as exc:
        await session.rollback()
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Failed to process spin") from exc

