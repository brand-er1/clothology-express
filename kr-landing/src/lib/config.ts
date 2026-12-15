// 브라우저에 공개해도 되는 설정 (Vercel 환경변수 NEXT_PUBLIC_*)
export const siteConfig = {
  siteUrl: (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3200").replace(/\/$/, ""),
  metaPixelId: process.env.NEXT_PUBLIC_META_PIXEL_ID || "1216696009252721", // BRAND-ER Meta 픽셀
  ga4Id: process.env.NEXT_PUBLIC_GA4_ID || "",
  kakaoUrl: process.env.NEXT_PUBLIC_KAKAO_URL ?? "https://open.kakao.com/o/sxDGCT4h",
  tel: process.env.NEXT_PUBLIC_TEL ?? "010-5946-4710",
  naverSiteVerification: process.env.NEXT_PUBLIC_NAVER_SITE_VERIFICATION || "",
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL || "",
  supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "",
  brand: { name: "BRAND-ER", ko: "브랜더", mainSite: "https://brand-er.store" },
  company: {
    name: "브랜더(BRAND-ER)",
    representative: "김하성",
    address: "경기도 하남시 미사대로 550, 현대지식산업센터1차 10층 C-0001호",
    bizNo: "704-04-03387",
    privacyContact: "hasung03@gmail.com"
  }
};
export const kakaoEnabled = () => Boolean(siteConfig.kakaoUrl);
