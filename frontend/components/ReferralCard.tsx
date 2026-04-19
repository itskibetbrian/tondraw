"use client";

import { useEffect, useState } from "react";

import { getReferralLink, type ReferralLink } from "@/lib/api";
import { SoundManager } from "@/lib/sounds";
import { haptic, openTelegramLink } from "@/lib/telegram";

export function ReferralCard() {
  const [data, setData] = useState<ReferralLink | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const referral = await getReferralLink();
        if (active) {
          setData(referral);
        }
      } catch (error) {
        if (active) {
          setMessage(error instanceof Error ? error.message : "Failed to load referral link");
        }
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, []);

  const handleCopy = async () => {
    if (!data) {
      return;
    }
    await navigator.clipboard.writeText(data.link);
    SoundManager.play("click");
    haptic.selection();
    setMessage("Referral link copied");
  };

  const handleShare = () => {
    if (!data) {
      return;
    }
    SoundManager.play("click");
    haptic.selection();
    openTelegramLink(`https://t.me/share/url?url=${encodeURIComponent(data.link)}&text=${encodeURIComponent("Join me on Tondraw!")}`);
  };

  return (
    <div className="glass-card p-5">
      <p className="text-xs uppercase tracking-[0.35em] text-[var(--tg-hint)]">Referral Club</p>
      <h2 className="font-heading mt-2 text-2xl font-black">Invite friends</h2>
      <p className="mt-3 break-all text-sm text-white/80">{data?.link ?? "Loading referral link..."}</p>
      <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
        <div className="rounded-2xl bg-white/5 p-3">
          <p className="text-[var(--tg-hint)]">Friends referred</p>
          <p className="mt-2 text-2xl font-bold">{data?.referral_count ?? 0}</p>
        </div>
        <div className="rounded-2xl bg-white/5 p-3">
          <p className="text-[var(--tg-hint)]">Coins earned</p>
          <p className="mt-2 text-2xl font-bold">{data?.total_coins_earned ?? 0}</p>
        </div>
      </div>
      <div className="mt-4 flex gap-3">
        <button type="button" onClick={handleCopy} className="tg-button flex-1 rounded-2xl px-4 py-3 font-semibold">
          Copy link
        </button>
        <button
          type="button"
          onClick={handleShare}
          className="flex-1 rounded-2xl border border-white/15 bg-white/10 px-4 py-3 font-semibold text-white"
        >
          Share
        </button>
      </div>
      {message ? <p className="mt-3 text-sm text-[var(--tg-hint)]">{message}</p> : null}
    </div>
  );
}
