// US 랜딩(public/us.html) 전용 Tailwind 설정 — 한국 랜딩(kr-landing/tailwind.config.ts)과 같은 테마
// 빌드: npm run build:us-css  →  public/us.css
/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [__dirname + "/../public/us.html"],
  theme: {
    borderRadius: { none: "0", sm: "2px", full: "9999px" },
    extend: {
      colors: {
        ink: "#141112",
        sub: "#5f5759",
        ivory: "#f6f2ea",
        paper: "#fbf9f5",
        line: "#e3ddd3",
        burgundy: { DEFAULT: "#6e1628", dark: "#56101f", soft: "#f4e9eb" }
      },
      fontFamily: {
        sans: ["Noto Sans KR", "Helvetica Neue", "Arial", "sans-serif"],
        en: ["Noto Sans KR", "Helvetica Neue", "Arial", "sans-serif"]
      },
      letterSpacing: { ko: "-0.03em" }
    }
  },
  plugins: []
};
