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
        kakao: "#FEE500"
      },
      fontFamily: {
        sans: ["var(--font-noto)", "Apple SD Gothic Neo", "Malgun Gothic", "sans-serif"],
        en: ["var(--font-noto)", "Helvetica Neue", "Arial", "sans-serif"]
      },
      letterSpacing: { ko: "-0.03em" },
      boxShadow: {}
    }
  },
  plugins: []
} satisfies Config;
