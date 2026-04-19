"use client";

import { useMemo, useState } from "react";

import { spinSlot, type SpinResponse, type User } from "@/lib/api";

const SYMBOLS = ["🍒", "🍋", "🍊", "🍇", "💎", "⭐", "7️⃣"] as const;

type SlotMachineProps = {
  user: User | null;
  refetch: () => Promise<void>;
};

function randomSymbols(): [string, string, string] {
  const pick = () => SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)];
  return [pick(), pick(), pick()];
}

function prizeSymbols(result: SpinResponse): [string, string, string] {
  switch (result.prize_type) {
    case "coins":
      return result.coins_won >= 500 ? ["7️⃣", "7️⃣", "7️⃣"] : ["💎", "⭐", "💎"];
    case "free_spin":
      return ["🎰", "🎰", "🎰"];
    default:
      return ["🍋", "🍇", "🍒"];
  }
}

export function SlotMachine({ user, refetch }: SlotMachineProps) {
  const [reels, setReels] = useState<[string, string, string]>(["🍒", "🍋", "7️⃣"]);
  const [spinning, setSpinning] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const canSpin = useMemo(() => {
    if (!user) {
      return false;
    }
    return user.free_spins > 0 || user.coin_balance >= 5;
  }, [user]);

  const handleSpin = async () => {
    if (!user || spinning || !canSpin) {
      return;
    }

    setSpinning(true);
    setMessage(null);

    const shuffle = window.setInterval(() => {
      setReels(randomSymbols());
    }, 120);

    try {
      const result = await spinSlot(user.free_spins > 0);
      window.setTimeout(() => {
        window.clearInterval(shuffle);
        setReels(prizeSymbols(result));
        setMessage(`${result.prize_name}${result.coins_won > 0 ? ` • +${result.coins_won} coins` : ""}`);
        setSpinning(false);
        void refetch();
      }, 2200);
    } catch (err) {
      window.clearInterval(shuffle);
      setSpinning(false);
      setMessage(err instanceof Error ? err.message : "Spin failed");
    }
  };

  return (
    <section className="glass-card mt-6 p-5">
      <div className="mb-5 text-center">
        <p className="text-xs uppercase tracking-[0.4em] text-accent">Ton Jackpot</p>
        <h2 className="mt-2 text-3xl font-black">3 Reel Slot</h2>
      </div>

      <div className="rounded-[2rem] border border-white/10 bg-black/30 p-4">
        <div className="grid grid-cols-3 gap-3">
          {reels.map((symbol, index) => (
            <div
              key={`${symbol}-${index}`}
              className={`flex h-24 items-center justify-center rounded-2xl bg-white/10 text-4xl ${
                spinning ? "animate-reel" : ""
              }`}
              style={{
                animationDuration: index === 0 ? "1s" : index === 1 ? "1.6s" : "2.2s",
                animationIterationCount: spinning ? "infinite" : 0,
              }}
            >
              {symbol}
            </div>
          ))}
        </div>
      </div>

      <button
        type="button"
        onClick={handleSpin}
        disabled={spinning || !canSpin}
        className="mt-5 w-full rounded-2xl bg-accent px-4 py-4 text-lg font-black text-ink transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {user && user.free_spins > 0 ? "SPIN — FREE" : "SPIN — 5 coins"}
      </button>

      {message ? (
        <div className="mt-4 rounded-2xl border border-mint/40 bg-mint/15 p-4 text-center text-sm font-medium text-mint">
          {message}
        </div>
      ) : null}
    </section>
  );
}

