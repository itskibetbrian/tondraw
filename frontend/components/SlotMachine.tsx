"use client";

import { useEffect, useMemo, useState } from "react";

import { JackpotCelebration } from "@/components/JackpotCelebration";
import { getReferralLink, type ReferralLink, spinSlot, type SpinResponse, type User } from "@/lib/api";
import { SoundManager } from "@/lib/sounds";
import { haptic, switchInlineQuery } from "@/lib/telegram";

const SYMBOLS = ["🍒", "🍋", "🍊", "🍇", "💎", "⭐", "7️⃣"] as const;

type SlotMachineProps = {
  user: User | null;
  refetch: () => Promise<void>;
};

function randomSymbols(): [string, string, string] {
  const pick = () => SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)];
  return [pick(), pick(), pick()];
}

export function SlotMachine({ user, refetch }: SlotMachineProps) {
  const [reels, setReels] = useState<[string, string, string]>(["🍒", "🍋", "7️⃣"]);
  const [spinning, setSpinning] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [lastResult, setLastResult] = useState<SpinResponse | null>(null);
  const [showJackpot, setShowJackpot] = useState(false);
  const [referral, setReferral] = useState<ReferralLink | null>(null);

  const canSpin = useMemo(() => {
    if (!user) {
      return false;
    }
    return user.free_spins > 0 || user.coin_balance >= 5;
  }, [user]);

  useEffect(() => {
    let active = true;
    const loadReferral = async () => {
      try {
        const data = await getReferralLink();
        if (active) {
          setReferral(data);
        }
      } catch {
        if (active) {
          setReferral(null);
        }
      }
    };
    void loadReferral();
    return () => {
      active = false;
    };
  }, []);

  const playResultEffects = (result: SpinResponse) => {
    if (result.prize_type === "free_spin") {
      SoundManager.play("free_spin");
      haptic.success();
      return;
    }
    if (result.prize_type === "coins" && result.coins_won >= 500) {
      SoundManager.play("jackpot");
      setShowJackpot(true);
      return;
    }
    if (result.prize_type === "coins" && result.coins_won >= 100) {
      SoundManager.play("win_big");
      haptic.success();
      return;
    }
    if (result.prize_type === "coins" && result.coins_won > 0) {
      SoundManager.play("win_small");
      haptic.success();
      return;
    }
    SoundManager.play("nothing");
    haptic.error();
  };

  const handleSpin = async () => {
    if (!user || spinning || !canSpin) {
      haptic.error();
      setMessage("You need more coins or a free spin.");
      return;
    }

    SoundManager.play("click");
    haptic.medium();
    setSpinning(true);
    setMessage(null);
    setLastResult(null);

    const shuffle = window.setInterval(() => {
      setReels(randomSymbols());
    }, 120);
    SoundManager.play("spin");

    try {
      const result = await spinSlot(user.free_spins > 0);
      const finalReels = result.reel_result as [string, string, string];
      const stopTimes = [1000, 1600, 2200];

      stopTimes.forEach((delay, index) => {
        window.setTimeout(() => {
          setReels((current) => {
            const next = [...current] as [string, string, string];
            next[index] = finalReels[index];
            return next;
          });
          haptic.light();
          if (index === 2) {
            window.clearInterval(shuffle);
            SoundManager.stop("spin");
            playResultEffects(result);
            setMessage(`${result.prize_name}${result.coins_won > 0 ? ` • +${result.coins_won} coins` : ""}`);
            setLastResult(result);
            setSpinning(false);
            void refetch();
          }
        }, delay);
      });
    } catch (err) {
      window.clearInterval(shuffle);
      SoundManager.stop("spin");
      haptic.error();
      setSpinning(false);
      setMessage(err instanceof Error ? err.message : "Spin failed");
    }
  };

  const handleShareWin = () => {
    if (!lastResult || !referral) {
      return;
    }

    let shareMessage = "";
    if (lastResult.prize_type === "coins" && lastResult.coins_won >= 500) {
      shareMessage = `🎰 I just hit the JACKPOT and won 500 coins on Tondraw! Try your luck 👉 ${referral.link}`;
    } else if (lastResult.prize_type === "coins" && lastResult.coins_won > 0) {
      shareMessage = `🪙 I just won ${lastResult.coins_won} coins on Tondraw! 👉 ${referral.link}`;
    } else if (lastResult.prize_type === "free_spin") {
      shareMessage = `🎡 I won a free spin on Tondraw! 👉 ${referral.link}`;
    }

    if (shareMessage) {
      SoundManager.play("click");
      haptic.selection();
      switchInlineQuery(shareMessage);
    }
  };

  return (
    <section className="glass-card mt-6 p-5">
      <div className="mb-5 text-center">
        <p className="text-xs uppercase tracking-[0.4em] text-accent">Tondraw</p>
        <h2 className="font-heading mt-2 text-3xl font-black">3 Reel Slot</h2>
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
        className="tg-button mt-5 w-full rounded-2xl px-4 py-4 text-lg font-black transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {user && user.free_spins > 0 ? "SPIN — FREE" : "SPIN — 5 coins"}
      </button>

      {message ? (
        <div className="mt-4 rounded-2xl border border-mint/40 bg-mint/15 p-4 text-center text-sm font-medium text-mint">
          {message}
        </div>
      ) : null}

      {lastResult && (lastResult.coins_won > 0 || lastResult.prize_type === "free_spin") ? (
        <button
          type="button"
          onClick={handleShareWin}
          className="mt-4 w-full rounded-2xl border border-white/15 bg-white/10 px-4 py-3 text-sm font-semibold text-white"
        >
          Share Win
        </button>
      ) : null}

      {showJackpot ? <JackpotCelebration coinsWon={500} onClose={() => setShowJackpot(false)} /> : null}
    </section>
  );
}
