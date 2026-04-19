"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect } from "react";

import { SoundManager } from "@/lib/sounds";
import { applyTelegramTheme, haptic, initTelegram } from "@/lib/telegram";

type AppFrameProps = {
  children: React.ReactNode;
};

const navItems = [
  { href: "/", label: "Home", icon: "🏠" },
  { href: "/shop", label: "Shop", icon: "🛒" },
  { href: "/wins", label: "Wins", icon: "🎁" },
  { href: "/leaderboard", label: "Leaderboard", icon: "🏆" },
];

export function AppFrame({ children }: AppFrameProps) {
  const pathname = usePathname();

  useEffect(() => {
    initTelegram();
    const cleanup = applyTelegramTheme();
    return cleanup;
  }, []);

  return (
    <div className="app-shell px-4 pt-5">
      <AnimatePresence mode="wait">
        <motion.main
          key={pathname}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.18 }}
          className="relative z-10 flex-1"
        >
          {children}
        </motion.main>
      </AnimatePresence>
      <nav className="fixed bottom-4 left-1/2 z-20 flex w-[calc(100%-2rem)] max-w-md -translate-x-1/2 gap-2 rounded-full border border-white/15 bg-white/10 p-2 shadow-panel backdrop-blur-2xl">
        {navItems.map((item) => {
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => {
                SoundManager.play("click");
                haptic.selection();
              }}
              className={`flex flex-1 flex-col items-center justify-center rounded-full px-3 py-2 text-center text-[11px] font-semibold transition ${
                active ? "bg-white/15 text-white" : "text-white/80 hover:bg-white/15 hover:text-white"
              }`}
            >
              <span className="text-base leading-none">{item.icon}</span>
              <span className="mt-1 leading-none">{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
