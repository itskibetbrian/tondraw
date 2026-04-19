"use client";

import { SlotMachine } from "@/components/SlotMachine";
import { StreakBanner } from "@/components/StreakBanner";
import { UserStats } from "@/components/UserStats";
import { useUser } from "@/hooks/useUser";

export default function HomePage() {
  const { user, loading, error, refetch } = useUser();

  return (
    <div className="space-y-5 pb-8">
      <section className="pt-4 text-center">
        <h1 className="font-heading text-4xl font-black">Tondraw</h1>
        <p className="mx-auto mt-3 max-w-sm text-sm text-white/70">
          Spend coins, trigger jackpots, and stack bonus spins inside the Tondraw machine.
        </p>
      </section>

      {user && user.coins_awarded > 0 && user.streak_day ? (
        <StreakBanner
          streakDay={user.streak_day}
          coinsAwarded={user.coins_awarded}
          nextMilestone={user.next_milestone}
        />
      ) : null}
      <UserStats user={user} loading={loading} />
      {error ? <div className="glass-card p-4 text-rosy">{error}</div> : null}
      <SlotMachine user={user} refetch={refetch} />
    </div>
  );
}
