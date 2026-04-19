import { GiftsList } from "@/components/GiftsList";

export default function WinsPage() {
  return (
    <div className="space-y-5 pb-8 pt-4">
      <section>
        <p className="text-xs uppercase tracking-[0.35em] text-white/60">Win History</p>
        <h1 className="mt-2 text-4xl font-black">Your Prizes</h1>
      </section>
      <GiftsList />
    </div>
  );
}

