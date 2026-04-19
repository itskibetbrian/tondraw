"use client";

import confetti from "canvas-confetti";
import { useEffect, useMemo, useState } from "react";

import { haptic } from "@/lib/telegram";

type JackpotCelebrationProps = {
  coinsWon: number;
  onClose: () => void;
};

export function JackpotCelebration({ coinsWon, onClose }: JackpotCelebrationProps) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const end = Date.now() + 4000;
    const colors = ["#FFD700", "#FFA500", "#FF6B00"];

    const burst = () => {
      confetti({ particleCount: 90, angle: 60, spread: 60, origin: { x: 0 }, colors });
      confetti({ particleCount: 90, angle: 120, spread: 60, origin: { x: 1 }, colors });
    };

    burst();
    const confettiTimer = window.setInterval(() => {
      if (Date.now() > end) {
        window.clearInterval(confettiTimer);
        return;
      }
      burst();
    }, 700);

    haptic.heavy();
    window.setTimeout(() => haptic.heavy(), 200);
    window.setTimeout(() => haptic.heavy(), 400);

    const started = performance.now();
    let frame = 0;
    const animate = (timestamp: number) => {
      const progress = Math.min((timestamp - started) / 2000, 1);
      setCount(Math.round(coinsWon * progress));
      if (progress < 1) {
        frame = window.requestAnimationFrame(animate);
      }
    };
    frame = window.requestAnimationFrame(animate);

    const closeTimer = window.setTimeout(onClose, 4000);
    return () => {
      window.clearTimeout(closeTimer);
      window.clearInterval(confettiTimer);
      window.cancelAnimationFrame(frame);
    };
  }, [coinsWon, onClose]);

  const subtext = useMemo(() => `+${count} coins`, [count]);

  return (
    <button
      type="button"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#03050b]/85 px-6 text-center backdrop-blur-sm"
    >
      <div className="glass-card animate-drift w-full max-w-sm p-8">
        <p className="font-heading text-4xl font-black text-accent">JACKPOT! 🎰</p>
        <p className="mt-4 text-5xl font-black text-white">{subtext}</p>
        <p className="mt-3 text-sm text-[var(--tg-hint)]">Tap anywhere to close</p>
      </div>
    </button>
  );
}
