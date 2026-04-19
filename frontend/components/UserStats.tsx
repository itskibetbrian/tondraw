"use client";

import { useState } from "react";

import { VipBadge } from "@/components/VipBadge";
import { Skeleton } from "@/components/ui/Skeleton";
import { SoundManager } from "@/lib/sounds";
import type { User } from "@/lib/api";

type UserStatsProps = {
  user: User | null;
  loading: boolean;
};

function StatSkeleton() {
  return <Skeleton className="h-20 rounded-2xl" />;
}

export function UserStats({ user, loading }: UserStatsProps) {
  const [muted, setMuted] = useState(SoundManager.isMuted());

  const handleToggleMute = () => {
    const nextMuted = !muted;
    SoundManager.setMuted(nextMuted);
    if (!nextMuted) {
      SoundManager.play("click");
    }
    setMuted(nextMuted);
  };

  if (loading) {
    return (
      <div className="grid grid-cols-2 gap-3">
        <StatSkeleton />
        <StatSkeleton />
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="glass-card p-4">
        <div className="flex items-center justify-between gap-3 text-left">
          <div>
            <p className="text-sm text-[var(--tg-hint)]">Player</p>
            <p className="font-heading mt-1 text-2xl font-black">{user?.first_name ?? user?.username ?? "Tondrawer"}</p>
          </div>
          <button
            type="button"
            onClick={handleToggleMute}
            className="rounded-full border border-white/15 bg-white/10 px-3 py-2 text-lg"
          >
            {muted ? "🔇" : "🔊"}
          </button>
        </div>
        <div className="mt-4">
          <VipBadge vipTier={user?.vip_tier ?? "bronze"} spinsToNextTier={user?.spins_to_next_tier ?? 0} />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
      <div className="glass-card p-4">
        <p className="text-sm uppercase tracking-[0.24em] text-white/60">Coins</p>
        <div className="mt-2 flex items-center gap-2 text-2xl font-bold">
          <span>🪙</span>
          <span>{user?.coin_balance ?? 0}</span>
        </div>
      </div>
      <div className="glass-card p-4">
        <p className="text-sm uppercase tracking-[0.24em] text-white/60">Free Spins</p>
        <div className="mt-2 flex items-center gap-2 text-2xl font-bold">
          <span>🎰</span>
          <span>{user?.free_spins ?? 0}</span>
        </div>
      </div>
      </div>
    </div>
  );
}
