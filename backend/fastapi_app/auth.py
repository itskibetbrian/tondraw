import hashlib
import hmac
import json
import os
from dataclasses import dataclass
from urllib.parse import parse_qsl

from fastapi import Header, HTTPException, Request, status


@dataclass(slots=True)
class TelegramAuthContext:
    telegram_id: int
    username: str | None = None
    first_name: str | None = None
    last_name: str | None = None


def _get_bot_token() -> str:
    token = os.getenv("BOT_TOKEN") or os.getenv("TELEGRAM_BOT_TOKEN")
    if not token:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Telegram bot token is not configured",
        )
    return token


def _build_data_check_string(values: dict[str, str]) -> str:
    return "\n".join(f"{key}={value}" for key, value in sorted(values.items()) if key != "hash")


def _validate_init_data(init_data: str) -> TelegramAuthContext:
    parsed = dict(parse_qsl(init_data, keep_blank_values=True))
    incoming_hash = parsed.get("hash")
    raw_user = parsed.get("user")

    if not incoming_hash or not raw_user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Missing Telegram initData hash or user")

    secret_key = hmac.new(b"WebAppData", _get_bot_token().encode("utf-8"), hashlib.sha256).digest()
    data_check_string = _build_data_check_string(parsed)
    calculated_hash = hmac.new(secret_key, data_check_string.encode("utf-8"), hashlib.sha256).hexdigest()

    if not hmac.compare_digest(calculated_hash, incoming_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid Telegram initData signature")

    try:
        user_payload = json.loads(raw_user)
        telegram_id = int(user_payload["id"])
    except (ValueError, KeyError, TypeError, json.JSONDecodeError) as exc:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid Telegram user payload") from exc

    return TelegramAuthContext(
        telegram_id=telegram_id,
        username=user_payload.get("username"),
        first_name=user_payload.get("first_name"),
        last_name=user_payload.get("last_name"),
    )


async def get_current_user(
    request: Request,
    authorization: str | None = Header(default=None, alias="Authorization"),
    x_dev_telegram_id: str | None = Header(default=None, alias="X-Dev-Telegram-Id"),
) -> TelegramAuthContext:
    if os.getenv("ENV", "").lower() == "development" and x_dev_telegram_id:
        try:
            telegram_id = int(x_dev_telegram_id)
        except ValueError as exc:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid X-Dev-Telegram-Id header") from exc
        return TelegramAuthContext(telegram_id=telegram_id, first_name="Dev", username="dev_user")

    if not authorization or not authorization.lower().startswith("tma "):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing Telegram authorization header. Expected 'Authorization: tma <initData>'",
        )

    init_data = authorization[4:].strip()
    if not init_data:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Empty Telegram initData")

    context = _validate_init_data(init_data)
    request.state.telegram_user = context
    return context

