"use client";

import type { User } from "@/lib/api";

type UserStatsProps = {
  user: User | null;
  loading: boolean;
};

function StatSkeleton() {
  return <div className="h-20 animate-pulse rounded-2xl bg-white/10" />;
}

export function UserStats({ user, loading }: UserStatsProps) {
  if (loading) {
    return (
      <div className="grid grid-cols-2 gap-3">
        <StatSkeleton />
        <StatSkeleton />
      </div>
    );
  }

  return (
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
  );
}

