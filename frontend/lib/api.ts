"use client";

import { getInitData } from "@/lib/telegram";

export type User = {
  id: number;
  telegram_id: number;
  username: string | null;
  first_name: string | null;
  last_name: string | null;
  coin_balance: number;
  free_spins: number;
  login_streak: number;
  longest_streak: number;
  referral_count: number;
  total_spins: number;
  vip_tier: string;
  streak_day: number | null;
  coins_awarded: number;
  next_milestone: number | null;
  spins_to_next_tier: number;
  created_at: string;
  updated_at: string;
};

export type SpinResponse = {
  prize_name: string;
  prize_type: "coins" | "free_spin" | "none";
  coins_won: number;
  new_balance: number;
  free_spins_remaining: number;
  reel_result: string[];
  vip_tier: string;
  spins_to_next_tier: number;
};

export type PrizeGift = {
  id: number;
  user_id: number;
  prize_name: string;
  prize_type: "coins" | "free_spin" | "none";
  prize_value: number;
  won_at: string;
};

export type Package = {
  id: string;
  label: string;
  coins: number;
  price_ton: string;
};

export type PaymentResponse = {
  payment_id: number;
  status: "pending" | "confirmed" | "failed";
};

export type ReferralLink = {
  link: string;
  referral_count: number;
  total_coins_earned: number;
};

export type LeaderboardEntry = {
  rank: number;
  username: string | null;
  first_name: string | null;
  coins_won: number;
  spin_count: number;
  vip_tier: string;
  is_current_user: boolean;
};

export type LeaderboardResponse = {
  entries: LeaderboardEntry[];
  current_user_rank: number | null;
};

export class ApiError extends Error {
  status: number;
  retryAfter: number | null;

  constructor(message: string, status: number, retryAfter: number | null = null) {
    super(message);
    this.status = status;
    this.retryAfter = retryAfter;
  }
}

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  headers.set("Content-Type", "application/json");

  const initData = getInitData();
  if (initData) {
    headers.set("Authorization", `tma ${initData}`);
  } else if (process.env.NODE_ENV !== "production") {
    headers.set("X-Dev-Telegram-Id", "12345");
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers,
    cache: "no-store",
  });

  if (!response.ok) {
    const payload = (await response.json().catch(() => ({ detail: "Request failed" }))) as {
      detail?: string;
      error?: string;
      retry_after?: number;
    };
    if (response.status === 429) {
      throw new ApiError("Slow down! Wait a moment.", 429, payload.retry_after ?? null);
    }
    throw new ApiError(payload.detail ?? payload.error ?? "Request failed", response.status, payload.retry_after ?? null);
  }

  return (await response.json()) as T;
}

export async function spinSlot(useFreeSpin: boolean): Promise<SpinResponse> {
  return request<SpinResponse>("/api/spin", {
    method: "POST",
    body: JSON.stringify({ use_free_spin: useFreeSpin }),
  });
}

export async function getUser(): Promise<User> {
  return request<User>("/api/user/upsert", { method: "POST", body: JSON.stringify({}) });
}

export async function fetchUser(): Promise<User> {
  return request<User>("/api/user");
}

export async function getShopPackages(): Promise<Package[]> {
  return request<Package[]>("/api/shop/packages");
}

export async function purchaseCoins(packageId: string, txHash: string): Promise<PaymentResponse> {
  return request<PaymentResponse>("/api/shop/purchase", {
    method: "POST",
    body: JSON.stringify({ package_id: packageId, tx_hash: txHash }),
  });
}

export async function getGifts(): Promise<PrizeGift[]> {
  return request<PrizeGift[]>("/api/user/gifts");
}

export async function getReferralLink(): Promise<ReferralLink> {
  return request<ReferralLink>("/api/user/referral-link");
}

export async function getWeeklyLeaderboard(): Promise<LeaderboardResponse> {
  return request<LeaderboardResponse>("/api/leaderboard/weekly");
}
