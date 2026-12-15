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

function metaPixelBase(id: string) {
  return `(function(){try{if(localStorage.getItem("brander_jp_consent_v1")==="denied"||location.pathname.indexOf("/admin")===0)return;}catch(e){}
!function(f,b,e,v,n,t,s)
{if(f.fbq)return;n=f.fbq=function(){n.callMethod?
n.callMethod.apply(n,arguments):n.queue.push(arguments)};
if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
n.queue=[];t=b.createElement(e);t.async=!0;
t.src=v;s=b.getElementsByTagName(e)[0];
s.parentNode.insertBefore(t,s)}(window, document,'script',
'https://connect.facebook.net/en_US/fbevents.js');
fbq('init', ${JSON.stringify(id)});
fbq('track', 'PageView');
})();`;
}

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#6e1628", viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ja" className={noto.variable}>
      <head>
        {siteConfig.metaPixelId ? (
          /* Meta Pixel Code (「必要なもののみ」を選んだ方と管理画面では読み込まない) */
          <script dangerouslySetInnerHTML={{ __html: metaPixelBase(siteConfig.metaPixelId) }} />
        ) : null}
      </head>
      <body className="font-sans">
        {siteConfig.metaPixelId ? (
          <noscript><img height="1" width="1" style={{ display: "none" }} alt="" src={`https://www.facebook.com/tr?id=${encodeURIComponent(siteConfig.metaPixelId)}&ev=PageView&noscript=1`} /></noscript>
        ) : null}
        {children}
        <TrackingBoot />
        <ConsentBanner />
      </body>
    </html>
  );
}
