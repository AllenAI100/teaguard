import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        tea: {
          deep: "#2D5A27",
          "deep-hover": "#23471E",
          "deep-light": "#3E7537",
          bud: "#E8F3E8",
          "bud-strong": "#D3E8D3",
          paper: "#FAF9F6",
          "paper-warm": "#F3EFE6",
          ink: "#1E2A1E",
          "ink-muted": "#4A5A4A",
          bamboo: "#8FA88B",
        },
        amber: {
          alert: "#D97706",
          "alert-bg": "#FEF3C7",
        },
        crimson: {
          alert: "#DC2626",
          "alert-bg": "#FEE2E2",
        },
      },
      fontFamily: {
        sans: [
          '"LXGWWenKai"',
          '"PingFang SC"',
          '"Hiragino Sans GB"',
          '"Noto Sans SC"',
          '"Microsoft YaHei"',
          "system-ui",
          "-apple-system",
          "sans-serif",
        ],
        serif: [
          '"LXGWWenKai"',
          '"Songti SC"',
          '"Noto Serif SC"',
          '"STSong"',
          "Georgia",
          "serif",
        ],
      },
      boxShadow: {
        phone:
          "0 24px 64px -12px rgba(45, 90, 39, 0.16), 0 8px 24px -6px rgba(30, 42, 30, 0.08)",
        card: "0 2px 12px -2px rgba(45, 90, 39, 0.07), 0 1px 3px rgba(30, 42, 30, 0.04)",
        "card-hover":
          "0 8px 24px -6px rgba(45, 90, 39, 0.14), 0 2px 6px rgba(30, 42, 30, 0.06)",
      },
      keyframes: {
        waveBar: {
          "0%, 100%": { transform: "scaleY(0.3)" },
          "50%": { transform: "scaleY(1)" },
        },
        scanLine: {
          "0%": { top: "0%", opacity: "0.2" },
          "50%": { top: "92%", opacity: "0.95" },
          "100%": { top: "0%", opacity: "0.2" },
        },
        fadeSlideUp: {
          "0%": { opacity: "0", transform: "translateY(12px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        pulseSoft: {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0.6" },
        },
      },
      animation: {
        "wave-1": "waveBar 0.7s ease-in-out infinite",
        "wave-2": "waveBar 0.9s ease-in-out 0.15s infinite",
        "wave-3": "waveBar 0.65s ease-in-out 0.3s infinite",
        "wave-4": "waveBar 0.85s ease-in-out 0.1s infinite",
        "wave-5": "waveBar 0.75s ease-in-out 0.25s infinite",
        "scan-line": "scanLine 2s ease-in-out infinite",
        "fade-slide-up": "fadeSlideUp 0.35s ease-out forwards",
        "pulse-soft": "pulseSoft 1.8s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};

export default config;
