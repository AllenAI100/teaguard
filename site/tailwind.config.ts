import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        tea: {
          deep: "#2D5A27",
          "deep-hover": "#23471E",
          bud: "#E8F3E8",
          paper: "#F7F5EF",
          ink: "#1B261B",
          "ink-muted": "#556455",
        },
      },
      fontFamily: {
        sans: [
          '"PingFang SC"',
          '"Noto Sans SC"',
          '"Microsoft YaHei"',
          "system-ui",
          "sans-serif",
        ],
        serif: [
          "var(--font-wenkai)",
          '"Songti SC"',
          '"Noto Serif SC"',
          "Georgia",
          "serif",
        ],
      },
      maxWidth: {
        reading: "42rem",
      },
    },
  },
  plugins: [],
};

export default config;
