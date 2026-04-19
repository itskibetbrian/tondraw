"use client";

import { useEffect, useState } from "react";

import { Skeleton } from "@/components/ui/Skeleton";
import { getWeeklyLeaderboard, type LeaderboardResponse } from "@/lib/api";

const medalMap: Record<number, string> = {
  1: "🥇",
  2: "🥈",
  3: "🥉",
};

export default function LeaderboardPage() {
  const [data, setData] = useState<LeaderboardResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const leaderboard = await getWeeklyLeaderboard();
        if (active) {
          setData(leaderboard);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="space-y-5 pb-8 pt-4">
      <section className="text-center">
        <p className="text-xs uppercase tracking-[0.35em] text-white/60">Tondraw Weekly</p>
        <h1 className="font-heading mt-2 text-4xl font-black">Leaderboard</h1>
      </section>
      <div className="space-y-3">
        {loading
          ? Array.from({ length: 10 }).map((_, index) => (
              <div key={index} className="glass-card p-4">
                <Skeleton className="h-5 w-32" />
                <Skeleton className="mt-3 h-4 w-24" />
              </div>
            ))
          : data?.entries.map((entry) => (
              <div
                key={entry.rank}
                className={`glass-card p-4 text-left ${entry.is_current_user ? "border-accent" : ""}`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="font-heading text-lg font-bold">
                      {medalMap[entry.rank] ?? `#${entry.rank}`} {entry.first_name ?? entry.username ?? "Anonymous"}
                    </p>
                    <p className="mt-1 text-sm text-[var(--tg-hint)]">
                      {entry.coins_won} coins • {entry.spin_count} spins • {entry.vip_tier}
                    </p>
                  </div>
                  {entry.is_current_user ? <span className="text-sm text-accent">You</span> : null}
                </div>
              </div>
            ))}
      </div>
      {data?.current_user_rank && !data.entries.some((entry) => entry.is_current_user) ? (
        <div className="glass-card p-4">Your rank: #{data.current_user_rank}</div>
      ) : null}
    </div>
  );
}
