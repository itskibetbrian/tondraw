"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";

import { Skeleton } from "@/components/ui/Skeleton";
import { getShopPackages, purchaseCoins, type Package } from "@/lib/api";
import { SoundManager } from "@/lib/sounds";
import { haptic } from "@/lib/telegram";

const TonConnectButton = dynamic(
  () => import("@tonconnect/ui-react").then((module) => module.TonConnectButton),
  { ssr: false },
);

export function TonPayment() {
  const manifestUrl = process.env.NEXT_PUBLIC_TONCONNECT_MANIFEST_URL;
  const [packages, setPackages] = useState<Package[]>([]);
  const [selectedPackage, setSelectedPackage] = useState<Package | null>(null);
  const [txHash, setTxHash] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const loadPackages = async () => {
      try {
        const data = await getShopPackages();
        if (active) {
          setPackages(data);
          setSelectedPackage(data[0] ?? null);
        }
      } catch (err) {
        if (active) {
          setMessage(err instanceof Error ? err.message : "Failed to load packages");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void loadPackages();
    return () => {
      active = false;
    };
  }, []);

  const selectedLabel = useMemo(() => {
    if (!selectedPackage) {
      return "Choose a package";
    }
    return `${selectedPackage.label} • ${selectedPackage.coins} coins • ${selectedPackage.price_ton} TON`;
  }, [selectedPackage]);

  const handleSubmit = async () => {
    if (!selectedPackage || !txHash) {
      haptic.error();
      setMessage("Connect your wallet, send the TON payment, then paste the transaction hash.");
      return;
    }

    try {
      SoundManager.play("click");
      setSubmitting(true);
      const response = await purchaseCoins(selectedPackage.id, txHash);
      setMessage(`Payment pending confirmation • ID ${response.payment_id}`);
      setTxHash("");
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Failed to submit payment");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="glass-card p-5">
        <p className="text-sm uppercase tracking-[0.24em] text-white/60">Packages</p>
        <div className="mt-4 space-y-3">
          {loading
            ? Array.from({ length: 4 }).map((_, index) => (
                <div key={index} className="rounded-2xl border border-white/10 p-4">
                  <Skeleton className="h-5 w-32" />
                  <Skeleton className="mt-3 h-4 w-20" />
                </div>
              ))
            : null}
          {packages.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setSelectedPackage(item);
                SoundManager.play("click");
                haptic.light();
              }}
              className={`w-full rounded-2xl border px-4 py-4 text-left transition ${
                selectedPackage?.id === item.id
                  ? "border-accent bg-accent/15"
                  : "border-white/10 bg-white/5 hover:bg-white/10"
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="font-semibold">{item.label}</p>
                  <p className="text-sm text-white/60">{item.coins} coins</p>
                </div>
                <span className="rounded-full bg-black/30 px-3 py-1 text-sm">{item.price_ton} TON</span>
              </div>
            </button>
          ))}
        </div>
      </div>

      <div className="glass-card space-y-4 p-5">
        <p className="text-sm uppercase tracking-[0.24em] text-white/60">Pay with TON</p>
        <p className="text-sm text-white/70">{selectedLabel}</p>
        {manifestUrl ? (
          <TonConnectButton className="!w-full" />
        ) : (
          <div className="rounded-2xl border border-amber-300/30 bg-amber-300/10 px-4 py-3 text-sm text-amber-100">
            Add `NEXT_PUBLIC_TONCONNECT_MANIFEST_URL` to enable wallet connection.
          </div>
        )}
        <input
          value={txHash}
          onChange={(event) => setTxHash(event.target.value)}
          placeholder="Paste transaction hash after sending payment"
          className="w-full rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-sm outline-none placeholder:text-white/35"
        />
        <button
          type="button"
          onClick={handleSubmit}
          disabled={submitting}
          className="tg-button w-full rounded-2xl px-4 py-3 font-bold disabled:opacity-50"
        >
          {submitting ? "Submitting..." : "Mark payment as sent"}
        </button>
        {message ? <p className="text-sm text-white/70">{message}</p> : null}
      </div>
    </div>
  );
}
