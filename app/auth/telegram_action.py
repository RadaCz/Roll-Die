"""Optional Telegram initData re-check on committed player actions."""

from __future__ import annotations

from fastapi import HTTPException

from app.db import User
from app.settings import Settings

from .telegram import InitDataError, verify_init_data

TELEGRAM_INIT_DATA_HEADER = "X-Telegram-Init-Data"


def verify_action_telegram_init_data(
    init_data: str | None,
    user: User,
    *,
    settings: Settings,
) -> None:
    """When the Mini App sends signed initData, it must match the linked telegram_id."""
    if not init_data or not init_data.strip():
        return
    if user.telegram_id is None:
        return
    token = (settings.bot_token or "").strip()
    if not token:
        return
    try:
        tg_user = verify_init_data(init_data, token)
    except InitDataError as error:
        raise HTTPException(401, str(error)) from error
    if tg_user.id != user.telegram_id:
        raise HTTPException(403, "Telegram session does not match this account")