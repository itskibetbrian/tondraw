from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..auth import TelegramAuthContext, get_current_user
from ..database import get_db_session
from ..extensions import limiter
from ..models import TonPayment, User
from ..schemas import PaymentResponse, PurchaseRequest, ShopPackage
from celery_app.tasks import confirm_ton_payment

router = APIRouter(prefix="/api/shop", tags=["shop"])

SHOP_PACKAGES = [
    ShopPackage(id="starter", label="Starter Pack", coins=100, price_ton=Decimal("0.5")),
    ShopPackage(id="boost", label="Boost Pack", coins=500, price_ton=Decimal("2")),
    ShopPackage(id="pro", label="Pro Pack", coins=1000, price_ton=Decimal("3.5")),
    ShopPackage(id="whale", label="Whale Pack", coins=5000, price_ton=Decimal("15")),
]


def _telegram_limit_key(request: Request) -> str:
    auth_context = getattr(request.state, "telegram_user", None)
    if auth_context is not None:
        return f"user:{auth_context.telegram_id}"
    return request.client.host if request.client else "anonymous"


@router.get("/packages", response_model=list[ShopPackage])
async def get_shop_packages() -> list[ShopPackage]:
    return SHOP_PACKAGES


@router.post("/purchase", response_model=PaymentResponse)
@limiter.limit("5/minute", key_func=_telegram_limit_key)
async def purchase_coins(
    request: Request,
    payload: PurchaseRequest,
    auth_context: TelegramAuthContext = Depends(get_current_user),
    session: AsyncSession = Depends(get_db_session),
) -> PaymentResponse:
    package = next((item for item in SHOP_PACKAGES if item.id == payload.package_id), None)
    if package is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Package not found")

    try:
        async with session.begin():
            result = await session.execute(select(User).where(User.telegram_id == auth_context.telegram_id))
            user = result.scalar_one_or_none()

            if user is None:
                raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

            payment = TonPayment(
                user_id=user.id,
                amount_ton=package.price_ton,
                coins_purchased=package.coins,
                tx_hash=payload.tx_hash,
                status="pending",
            )
            session.add(payment)
            await session.flush()
            payment_id = payment.id

        confirm_ton_payment.delay(payment_id, payload.tx_hash)
        return PaymentResponse(payment_id=payment_id, status="pending")
    except HTTPException:
        await session.rollback()
        raise
    except Exception as exc:
        await session.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Failed to create TON payment"
        ) from exc
