"use client";

import { useEffect, useMemo, useState } from "react";

import { haptic } from "@/lib/telegram";

type StreakBannerProps = {
  streakDay: number;
  coinsAwarded: number;
  nextMilestone: number | null;
};

export function StreakBanner({ streakDay, coinsAwarded, nextMilestone }: StreakBannerProps) {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    haptic.success();
    const timer = window.setTimeout(() => setVisible(false), 3000);
    return () => window.clearTimeout(timer);
  }, []);

  const progress = useMemo(() => {
    if (!nextMilestone) {
      return 100;
    }
    return Math.min(100, (streakDay / nextMilestone) * 100);
  }, [nextMilestone, streakDay]);

  if (!visible) {
    return null;
  }

  return (
    <div className="glass-card p-4">
      <p className="font-heading text-lg font-bold">Day {streakDay} streak 🔥 +{coinsAwarded} coins</p>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10">
        <div className="h-full rounded-full bg-mint" style={{ width: `${progress}%` }} />
      </div>
      <p className="mt-2 text-sm text-[var(--tg-hint)]">
        {nextMilestone ? `Next milestone on day ${nextMilestone}` : "Max streak milestone reached"}
      </p>
    </div>
  );
}
