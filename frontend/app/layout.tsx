import type { Metadata } from "next";
import { DM_Sans, Inter } from "next/font/google";
import Link from "next/link";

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

const navItems = [
  { href: "/", label: "Home" },
  { href: "/shop", label: "Shop" },
  { href: "/wins", label: "Wins" },
];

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
          <div className="app-shell px-4 pt-5">
            <main className="relative z-10 flex-1">{children}</main>
            <nav className="fixed bottom-4 left-1/2 z-20 flex w-[calc(100%-2rem)] max-w-md -translate-x-1/2 gap-2 rounded-full border border-white/15 bg-white/10 p-2 shadow-panel backdrop-blur-2xl">
              {navItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="flex-1 rounded-full px-4 py-3 text-center text-sm font-semibold text-white/80 transition hover:bg-white/15 hover:text-white"
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>
        </Providers>
      </body>
    </html>
  );
}
