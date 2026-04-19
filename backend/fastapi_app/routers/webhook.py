import os

from fastapi import APIRouter, Header, HTTPException, Request, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from telegram import Bot, InlineKeyboardButton, InlineKeyboardMarkup, Update, WebAppInfo

from ..extensions import limiter
from ..models import ReferralReward, Transaction, User
from ..database import AsyncSessionLocal
from ..schemas import WebhookResponse

router = APIRouter(prefix="/api", tags=["webhook"])

def _webhook_ip_key(request: Request) -> str:
    return request.client.host if request.client else "anonymous"


async def _upsert_webhook_user(session: AsyncSession, update: Update) -> tuple[User | None, bool]:
    message = update.effective_message
    telegram_user = update.effective_user
    if message is None or telegram_user is None:
        return None, False

    result = await session.execute(select(User).where(User.telegram_id == telegram_user.id))
    user = result.scalar_one_or_none()
    created = False
    if user is None:
        user = User(
            telegram_id=telegram_user.id,
            username=telegram_user.username,
            first_name=telegram_user.first_name,
            last_name=telegram_user.last_name,
        )
        session.add(user)
        created = True
    else:
        user.username = telegram_user.username
        user.first_name = telegram_user.first_name
        user.last_name = telegram_user.last_name
    await session.flush()
    return user, created


@router.post("/webhook", response_model=WebhookResponse)
@limiter.limit("30/minute", key_func=_webhook_ip_key)
async def telegram_webhook(
    request: Request,
    x_telegram_bot_api_secret_token: str | None = Header(
        default=None, alias="X-Telegram-Bot-Api-Secret-Token"
    ),
) -> WebhookResponse:
    expected_secret = os.getenv("WEBHOOK_SECRET")
    if not expected_secret:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="WEBHOOK_SECRET is not configured")
    if x_telegram_bot_api_secret_token != expected_secret:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid Telegram webhook secret")

    bot_token = os.getenv("TELEGRAM_BOT_TOKEN") or os.getenv("BOT_TOKEN")
    if not bot_token:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Telegram bot token is not configured")

    payload = await request.json()
    update = Update.de_json(payload, Bot(bot_token))

    try:
        async with AsyncSessionLocal() as session:
            async with session.begin():
                user, is_new_user = await _upsert_webhook_user(session, update)
                message = update.effective_message
                effective_user = update.effective_user

                if user and message and effective_user and is_new_user and message.text:
                    parts = message.text.split(maxsplit=1)
                    start_param = parts[1] if len(parts) > 1 else ""
                    if start_param.startswith("ref_"):
                        try:
                            referrer_telegram_id = int(start_param.removeprefix("ref_"))
                        except ValueError:
                            referrer_telegram_id = 0

                        if referrer_telegram_id and referrer_telegram_id != effective_user.id:
                            referrer_result = await session.execute(
                                select(User).where(User.telegram_id == referrer_telegram_id).with_for_update()
                            )
                            referrer = referrer_result.scalar_one_or_none()
                            if referrer is not None and user.referred_by is None:
                                user.referred_by = referrer.id
                                referrer.referral_count += 1
                                referrer.coin_balance += 50
                                session.add(
                                    ReferralReward(
                                        referrer_id=referrer.id,
                                        referred_id=user.id,
                                        coins_awarded=50,
                                    )
                                )
                                session.add(
                                    Transaction(
                                        user_id=referrer.id,
                                        transaction_type="reward",
                                        amount=50,
                                        description=f"Referral bonus for user {effective_user.id}",
                                    )
                                )

        message = update.effective_message
        effective_user = update.effective_user
        if message and effective_user and message.text and message.text.startswith("/start"):
            app_url = os.getenv("MINI_APP_URL", "https://example.com")
            bot = Bot(bot_token)
            keyboard = InlineKeyboardMarkup(
                [[InlineKeyboardButton(text="Open Tondraw", web_app=WebAppInfo(url=app_url))]]
            )
            await bot.send_message(
                chat_id=message.chat_id,
                text="Welcome to Tondraw. Tap below to launch the mini app.",
                reply_markup=keyboard,
            )

        return WebhookResponse(ok=True)
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Failed to process webhook") from exc
