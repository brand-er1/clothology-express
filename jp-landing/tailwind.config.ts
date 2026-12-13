import type { Config } from "tailwindcss";

export default {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    borderRadius: { none: "0", sm: "2px", full: "9999px" },
    extend: {
      colors: {
        ink: "#141112",
        sub: "#5f5759",
        ivory: "#f6f2ea",
        paper: "#fbf9f5",
        line: "#e3ddd3",
        burgundy: { DEFAULT: "#6e1628", dark: "#56101f", soft: "#f4e9eb" },
        line_green: "#06C755"
      },
      fontFamily: {
        sans: ["var(--font-noto)", "Hiragino Kaku Gothic ProN", "Hiragino Sans", "Yu Gothic", "Meiryo", "sans-serif"],
        en: ["var(--font-noto)", "Helvetica Neue", "Arial", "sans-serif"]
      },
      letterSpacing: { jp: "0.04em" },
      boxShadow: {}
    }
  },
  plugins: []
} satisfies Config;
