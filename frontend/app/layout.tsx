import type { Metadata } from "next";
import { DM_Sans, Inter } from "next/font/google";

import { AppFrame } from "@/components/AppFrame";
import { Providers } from "./providers";
import "./globals.css";

export const metadata: Metadata = {
  title: "Tondraw",
  description: "Tondraw slot machine powered by TON.",
};

const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-dm-sans",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter",
});

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${dmSans.variable} ${inter.variable}`}>
        <Providers>
          <div className="starfield" aria-hidden="true">
            <span className="star-layer star-layer-one" />
            <span className="star-layer star-layer-two" />
            <span className="nebula nebula-one" />
            <span className="nebula nebula-two" />
          </div>
          <AppFrame>{children}</AppFrame>
        </Providers>
      </body>
    </html>
  );
}
