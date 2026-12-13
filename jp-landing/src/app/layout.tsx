import type { Metadata, Viewport } from "next";
import { Noto_Sans_JP } from "next/font/google";
import "./globals.css";
import { siteConfig } from "@/lib/config";
import { TrackingBoot } from "@/components/TrackingBoot";
import { ConsentBanner } from "@/components/ConsentBanner";

const noto = Noto_Sans_JP({ subsets: ["latin"], weight: ["400", "500", "700"], display: "swap", variable: "--font-noto", preload: true });

const title = "韓国アパレルOEM・小ロット20着から｜BRAND-ER（ブランダー）";
const description = "オリジナルアパレルの企画から生地選び、パターン、サンプル制作、量産まで。韓国の生産ネットワークで小ロット20着から対応する BRAND-ER（ブランダー）。ブランド立ち上げ、オリジナルTシャツ・パーカー、チームウェアの制作相談は無料です。";

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.siteUrl),
  title, description,
  keywords: ["韓国 アパレル OEM", "アパレル OEM 小ロット", "服 制作 小ロット", "オリジナルブランド 立ち上げ", "韓国 服 制作", "オリジナルパーカー 制作", "チームウェア 制作", "サンプル制作", "アパレル 生産 韓国", "BRAND-ER", "ブランダー"],
  alternates: { canonical: "/" },
  openGraph: { type: "website", locale: "ja_JP", siteName: "BRAND-ER（ブランダー）", title: "あなたのアイデアを、韓国のものづくりでカタチに。｜BRAND-ER", description, url: "/", images: [{ url: "/og.jpg", width: 1200, height: 630, alt: "BRAND-ER 韓国アパレルOEM" }] },
  twitter: { card: "summary_large_image", title: "あなたのアイデアを、韓国のものづくりでカタチに。｜BRAND-ER", description, images: ["/og.jpg"] },
  icons: { icon: "/img/logo.png" },
  formatDetection: { telephone: false }
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#6e1628", viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ja" className={noto.variable}>
      <body className="font-sans">
        {children}
        <TrackingBoot />
        <ConsentBanner />
      </body>
    </html>
  );
}
