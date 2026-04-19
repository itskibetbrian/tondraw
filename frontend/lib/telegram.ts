"use client";

import WebApp from "@twa-dev/sdk";

type TelegramUser = {
  id: number;
  first_name: string;
  username?: string;
};

export function initTelegram(): void {
  if (typeof window === "undefined") {
    return;
  }

  try {
    WebApp.ready();
    WebApp.expand();
  } catch {
    // The Mini App SDK is unavailable outside Telegram.
  }
}

export function getInitData(): string {
  if (typeof window === "undefined") {
    return "";
  }

  try {
    return WebApp.initData || "";
  } catch {
    return "";
  }
}

export function getTelegramUser(): TelegramUser | null {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    const user = WebApp.initDataUnsafe.user;
    if (!user) {
      return null;
    }

    return {
      id: user.id,
      first_name: user.first_name,
      username: user.username,
    };
  } catch {
    return null;
  }
}

