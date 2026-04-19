import os

from fastapi import APIRouter, Header, HTTPException, Request, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from telegram import Bot, InlineKeyboardButton, InlineKeyboardMarkup, Update, WebAppInfo

from ..models import User
from ..database import AsyncSessionLocal
from ..schemas import WebhookResponse

router = APIRouter(prefix="/api", tags=["webhook"])


async def _upsert_webhook_user(session: AsyncSession, update: Update) -> None:
    message = update.effective_message
    telegram_user = update.effective_user
    if message is None or telegram_user is None:
        return

    result = await session.execute(select(User).where(User.telegram_id == telegram_user.id))
    user = result.scalar_one_or_none()
    if user is None:
        session.add(
            User(
                telegram_id=telegram_user.id,
                username=telegram_user.username,
                first_name=telegram_user.first_name,
                last_name=telegram_user.last_name,
            )
        )
    else:
        user.username = telegram_user.username
        user.first_name = telegram_user.first_name
        user.last_name = telegram_user.last_name


@router.post("/webhook", response_model=WebhookResponse)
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
                await _upsert_webhook_user(session, update)

        message = update.effective_message
        user = update.effective_user
        if message and user and message.text and message.text.startswith("/start"):
            app_url = os.getenv("MINI_APP_URL", "https://example.com")
            bot = Bot(bot_token)
            keyboard = InlineKeyboardMarkup(
                [[InlineKeyboardButton(text="Open Ton Jackpot", web_app=WebAppInfo(url=app_url))]]
            )
            await bot.send_message(
                chat_id=message.chat_id,
                text="Welcome to Ton Jackpot. Tap below to launch the mini app.",
                reply_markup=keyboard,
            )

        return WebhookResponse(ok=True)
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Failed to process webhook") from exc

