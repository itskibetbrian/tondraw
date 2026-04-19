from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..auth import TelegramAuthContext, get_current_user
from ..database import get_db_session
from ..models import Gift, User
from ..schemas import GiftResponse, UserResponse

router = APIRouter(prefix="/api/user", tags=["user"])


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


@router.get("", response_model=UserResponse)
async def get_user(
    auth_context: TelegramAuthContext = Depends(get_current_user),
    session: AsyncSession = Depends(get_db_session),
) -> UserResponse:
    try:
        async with session.begin():
            user = await _upsert_user(session, auth_context)
        return UserResponse.model_validate(user)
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
        async with session.begin():
            user = await _upsert_user(session, auth_context)
        return UserResponse.model_validate(user)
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

