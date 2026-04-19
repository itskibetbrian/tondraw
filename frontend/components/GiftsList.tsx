"use client";

import { useEffect, useState } from "react";

import { Skeleton } from "@/components/ui/Skeleton";
import { getGifts, type PrizeGift } from "@/lib/api";

export function GiftsList() {
  const [gifts, setGifts] = useState<PrizeGift[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    const loadGifts = async () => {
      try {
        const data = await getGifts();
        if (active) {
          setGifts(data);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : "Failed to load gifts");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void loadGifts();
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 5 }).map((_, index) => (
          <div key={index} className="glass-card p-4">
            <Skeleton className="h-5 w-32" />
            <Skeleton className="mt-3 h-4 w-24" />
            <Skeleton className="mt-4 h-4 w-40" />
          </div>
        ))}
      </div>
    );
  }

  if (error) {
    return <div className="glass-card p-5 text-rosy">{error}</div>;
  }

  if (gifts.length === 0) {
    return <div className="glass-card p-5 text-white/70">No wins yet — start spinning!</div>;
  }

  return (
    <div className="space-y-3">
      {gifts.map((gift) => (
        <div key={gift.id} className="glass-card p-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-lg font-semibold">{gift.prize_name}</p>
              <p className="mt-1 text-sm text-white/60">Value: {gift.prize_value}</p>
            </div>
            <p className="text-right text-xs uppercase tracking-[0.24em] text-white/50">
              {new Date(gift.won_at).toLocaleString()}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}
