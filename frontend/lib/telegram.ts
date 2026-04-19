"use client";

type TelegramUser = {
  id: number;
  first_name: string;
  username?: string;
};

declare global {
  interface Window {
    Telegram?: {
      WebApp?: {
        initData?: string;
        initDataUnsafe?: {
          user?: TelegramUser;
        };
        ready?: () => void;
        expand?: () => void;
        HapticFeedback?: {
          impactOccurred: (style: "light" | "medium" | "heavy") => void;
          notificationOccurred: (type: "success" | "warning" | "error") => void;
          selectionChanged: () => void;
        };
        themeParams: {
          bg_color?: string;
          text_color?: string;
          hint_color?: string;
          button_color?: string;
          button_text_color?: string;
        };
        onEvent: (eventType: string, handler: () => void) => void;
        offEvent: (eventType: string, handler: () => void) => void;
        openTelegramLink?: (url: string) => void;
        switchInlineQuery?: (
          query: string,
          chooseChatTypes?: Array<"users" | "groups" | "channels" | "bots">,
        ) => void;
      };
    };
  }
}

function getTelegramWebApp() {
  if (typeof window === "undefined") {
    return undefined;
  }
  return window.Telegram?.WebApp;
}

export function initTelegram(): void {
  const webApp = getTelegramWebApp();
  if (!webApp) {
    return;
  }

  try {
    webApp.ready?.();
    webApp.expand?.();
  } catch {
    // Telegram WebApp is unavailable outside Telegram.
  }
}

export function getInitData(): string {
  const webApp = getTelegramWebApp();
  return webApp?.initData ?? "";
}

export function getTelegramUser(): TelegramUser | null {
  const user = getTelegramWebApp()?.initDataUnsafe?.user;
  return user ?? null;
}

export const haptic = {
  light: () => getTelegramWebApp()?.HapticFeedback?.impactOccurred("light"),
  medium: () => getTelegramWebApp()?.HapticFeedback?.impactOccurred("medium"),
  heavy: () => getTelegramWebApp()?.HapticFeedback?.impactOccurred("heavy"),
  success: () => getTelegramWebApp()?.HapticFeedback?.notificationOccurred("success"),
  warning: () => getTelegramWebApp()?.HapticFeedback?.notificationOccurred("warning"),
  error: () => getTelegramWebApp()?.HapticFeedback?.notificationOccurred("error"),
  selection: () => getTelegramWebApp()?.HapticFeedback?.selectionChanged(),
};

function setThemeVariables(): void {
  const tg = getTelegramWebApp();
  if (!tg || typeof document === "undefined") {
    return;
  }

  document.documentElement.style.setProperty("--tg-bg", tg.themeParams.bg_color ?? "#070b16");
  document.documentElement.style.setProperty("--tg-text", tg.themeParams.text_color ?? "#dbe7ff");
  document.documentElement.style.setProperty("--tg-hint", tg.themeParams.hint_color ?? "#8ba0c5");
  document.documentElement.style.setProperty("--tg-button", tg.themeParams.button_color ?? "#f7c95f");
  document.documentElement.style.setProperty("--tg-button-text", tg.themeParams.button_text_color ?? "#070b16");
}

export function applyTelegramTheme(): (() => void) | undefined {
  const tg = getTelegramWebApp();
  if (!tg) {
    return undefined;
  }

  setThemeVariables();
  const listener = () => setThemeVariables();
  tg.onEvent("themeChanged", listener);
  return () => {
    tg.offEvent("themeChanged", listener);
  };
}

export function openTelegramLink(url: string): void {
  const tg = getTelegramWebApp();
  if (tg?.openTelegramLink) {
    tg.openTelegramLink(url);
    return;
  }
  window.open(url, "_blank", "noopener,noreferrer");
}

export function switchInlineQuery(message: string): void {
  const tg = getTelegramWebApp();
  if (tg?.switchInlineQuery) {
    tg.switchInlineQuery(message, ["users", "groups", "channels"]);
  }
}
