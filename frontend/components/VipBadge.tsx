"use client";

import { useMemo, useState } from "react";

type VipBadgeProps = {
  vipTier: string;
  spinsToNextTier: number;
};

const vipMap: Record<string, { label: string; icon: string; bonus: string }> = {
  bronze: { label: "Bronze", icon: "🥉", bonus: "+0%" },
  silver: { label: "Silver", icon: "🥈", bonus: "+15%" },
  gold: { label: "Gold", icon: "🥇", bonus: "+30%" },
  diamond: { label: "Diamond", icon: "💎", bonus: "+50%" },
};

export function VipBadge({ vipTier, spinsToNextTier }: VipBadgeProps) {
  const [open, setOpen] = useState(false);
  const meta = vipMap[vipTier] ?? vipMap.bronze;
  const progress = useMemo(() => {
    if (spinsToNextTier === 0) {
      return 100;
    }
    const nextThreshold = vipTier === "bronze" ? 50 : vipTier === "silver" ? 150 : vipTier === "gold" ? 800 : 0;
    if (nextThreshold === 0) {
      return 100;
    }
    return Math.max(0, Math.min(100, ((nextThreshold - spinsToNextTier) / nextThreshold) * 100));
  }, [spinsToNextTier, vipTier]);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-white/90"
      >
        {meta.icon} {meta.label}
      </button>
      <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/10">
        <div className="h-full rounded-full bg-accent transition-all" style={{ width: `${progress}%` }} />
      </div>
      <p className="mt-1 text-xs text-[var(--tg-hint)]">
        {spinsToNextTier === 0 ? "Top tier unlocked" : `${spinsToNextTier} spins to next tier`}
      </p>
      {open ? (
        <div className="absolute left-1/2 top-full z-20 mt-3 w-56 -translate-x-1/2 rounded-2xl border border-white/15 bg-[#0c1325]/95 p-3 text-left text-xs text-white shadow-panel">
          <p className="font-heading text-sm font-bold">{meta.label} tier</p>
          <p className="mt-2 text-white/70">Reward multiplier: {meta.bonus}</p>
          <p className="mt-1 text-white/70">Spin more to unlock better coin multipliers.</p>
        </div>
      ) : null}
    </div>
  );
}
