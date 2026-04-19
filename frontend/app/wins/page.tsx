import { GiftsList } from "@/components/GiftsList";
import { ReferralCard } from "@/components/ReferralCard";

export default function WinsPage() {
  return (
    <div className="space-y-5 pb-8 pt-4">
      <section className="text-center">
        <p className="text-xs uppercase tracking-[0.35em] text-white/60">Tondraw Wins</p>
        <h1 className="font-heading mt-2 text-4xl font-black">Your Prizes</h1>
      </section>
      <GiftsList />
      <ReferralCard />
    </div>
  );
}
