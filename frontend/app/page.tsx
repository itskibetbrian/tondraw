"use client";

import { SlotMachine } from "@/components/SlotMachine";
import { UserStats } from "@/components/UserStats";
import { useUser } from "@/hooks/useUser";

export default function HomePage() {
  const { user, loading, error, refetch } = useUser();

  return (
    <div className="space-y-5 pb-8">
      <section className="pt-4">
        <p className="text-xs uppercase tracking-[0.35em] text-white/60">Telegram Mini App</p>
        <h1 className="mt-2 text-4xl font-black">Spin for TON Glory</h1>
        <p className="mt-3 max-w-sm text-sm text-white/70">
          Spend coins, trigger jackpots, and stack bonus spins inside the Ton Jackpot machine.
        </p>
      </section>

      <UserStats user={user} loading={loading} />
      {error ? <div className="glass-card p-4 text-rosy">{error}</div> : null}
      <SlotMachine user={user} refetch={refetch} />
    </div>
  );
}

