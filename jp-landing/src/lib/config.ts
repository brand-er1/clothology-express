// ブラウザに公開してよい設定 (Vercel の環境変数 NEXT_PUBLIC_*)
export const siteConfig = {
  siteUrl: (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3100").replace(/\/$/, ""),
  metaPixelId: process.env.NEXT_PUBLIC_META_PIXEL_ID || "1216696009252721", // BRAND-ER 일본 랜딩 Meta 픽셀
  ga4Id: process.env.NEXT_PUBLIC_GA4_ID || "",
  lineUrl: process.env.NEXT_PUBLIC_LINE_URL || "",
  lineId: process.env.NEXT_PUBLIC_LINE_ID || "",
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL || "",
  supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "",
  brand: { name: "BRAND-ER", kana: "ブランダー", koreaSite: "https://brand-er.store" },
  company: {
    name: "BRAND-ER（ブランダー）",
    representative: "キム・ハソン",
    address: "大韓民国 경기도 하남시 미사대로 550, 현대지식산업센터1차 10층 C-0001호",
    bizNo: "704-04-03387（大韓民国 事業者登録番号）",
    privacyContact: "hasung03@gmail.com"
  }
};
export const lineEnabled = () => Boolean(siteConfig.lineUrl);
