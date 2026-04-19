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
        ink: "#10131a",
        card: "#1a2230",
        accent: "#ffb100",
        mint: "#57d7b1",
        rosy: "#ff6f61",
      },
      boxShadow: {
        panel: "0 24px 80px rgba(0, 0, 0, 0.28)",
      },
      keyframes: {
        reel: {
          "0%": { transform: "translateY(0%)" },
          "100%": { transform: "translateY(-75%)" },
        },
      },
      animation: {
        reel: "reel 0.2s linear infinite",
      },
    },
  },
  plugins: [],
};

export default config;

