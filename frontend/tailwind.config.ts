import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./hooks/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        ink: "#070b16",
        card: "#121a2f",
        accent: "#f7c95f",
        mint: "#83f3d0",
        rosy: "#ff8aa1",
        starlight: "#dbe7ff",
        aurora: "#7bb7ff",
      },
      fontFamily: {
        sans: ["var(--font-inter)", "sans-serif"],
        heading: ["var(--font-dm-sans)", "sans-serif"],
      },
      boxShadow: {
        panel: "0 24px 80px rgba(1, 8, 24, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.12)",
      },
      keyframes: {
        reel: {
          "0%": { transform: "translateY(0%)" },
          "100%": { transform: "translateY(-75%)" },
        },
        drift: {
          "0%": { transform: "translate3d(0, 0, 0) scale(1)" },
          "50%": { transform: "translate3d(0, -18px, 0) scale(1.04)" },
          "100%": { transform: "translate3d(0, 0, 0) scale(1)" },
        },
        shimmer: {
          "0%, 100%": { opacity: "0.35" },
          "50%": { opacity: "0.9" },
        },
      },
      animation: {
        reel: "reel 0.2s linear infinite",
        drift: "drift 12s ease-in-out infinite",
        shimmer: "shimmer 6s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};

export default config;
