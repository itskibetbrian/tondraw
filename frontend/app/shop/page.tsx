import { TonPayment } from "@/components/TonPayment";

export default function ShopPage() {
  return (
    <div className="space-y-5 pb-8 pt-4">
      <section className="text-center">
        <p className="text-xs uppercase tracking-[0.35em] text-white/60">Tondraw Shop</p>
        <h1 className="font-heading mt-2 text-4xl font-black">Top Up with TON</h1>
      </section>
      <TonPayment />
    </div>
  );
}
