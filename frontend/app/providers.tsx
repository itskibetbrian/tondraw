"use client";

import { useEffect } from "react";
import type { ReactNode } from "react";
import { TonConnectUIProvider } from "@tonconnect/ui-react";

import { initTelegram } from "@/lib/telegram";

type ProvidersProps = {
  children: ReactNode;
};

export function Providers({ children }: ProvidersProps) {
  useEffect(() => {
    initTelegram();
  }, []);

  const manifestUrl = process.env.NEXT_PUBLIC_TONCONNECT_MANIFEST_URL;

  if (!manifestUrl) {
    return <>{children}</>;
  }

  return (
    <TonConnectUIProvider manifestUrl={manifestUrl}>
      {children}
    </TonConnectUIProvider>
  );
}
