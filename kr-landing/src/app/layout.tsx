import type { Metadata, Viewport } from "next";
import { Noto_Sans_KR } from "next/font/google";
import "./globals.css";
import { siteConfig } from "@/lib/config";
import { TrackingBoot } from "@/components/TrackingBoot";
import { ConsentBanner } from "@/components/ConsentBanner";

const noto = Noto_Sans_KR({ subsets: ["latin"], weight: ["400", "500", "700"], display: "swap", variable: "--font-noto", preload: true });

const title = "의류 제작 · 소량 의류 제작 · 의류 OEM/ODM | 브랜더 BRAND-ER 국내 20장부터";
const description = "당신의 디자인, 브랜더가 제품으로 만듭니다. 원단 선정부터 패턴, 샘플, 본생산, 라벨까지. 국내 20장부터 소량 의류 제작, 국내·중국·일본 생산 네트워크. 단체복·유니폼 제작도 가능합니다. 무료 제작 상담 신청.";

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.siteUrl),
  title, description,
  keywords: ["의류 제작", "소량 의류 제작", "의류 OEM", "의류 ODM", "자체제작", "쇼핑몰 자체제작", "의류 브랜드 창업", "의류 샘플 제작", "단체복 제작", "유니폼 제작", "브랜더", "BRAND-ER"],
  alternates: { canonical: "/" },
  openGraph: { type: "website", locale: "ko_KR", siteName: "브랜더 BRAND-ER", title: "당신의 디자인, 브랜더가 제품으로 만듭니다 | BRAND-ER", description, url: "/", images: [{ url: "/og.jpg", width: 1200, height: 630, alt: "브랜더 BRAND-ER 의류 제작" }] },
  twitter: { card: "summary_large_image", title: "당신의 디자인, 브랜더가 제품으로 만듭니다 | BRAND-ER", description, images: ["/og.jpg"] },
  icons: { icon: "/img/logo.png" },
  formatDetection: { telephone: false },
  ...(siteConfig.naverSiteVerification ? { other: { "naver-site-verification": siteConfig.naverSiteVerification } } : {})
};

function metaPixelBase(id: string) {
  return `(function(){try{if(localStorage.getItem("brander_kr_consent_v1")==="denied"||location.pathname.indexOf("/admin")===0)return;}catch(e){}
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
    <html lang="ko" className={noto.variable}>
      <head>
        {siteConfig.metaPixelId ? (
          /* Meta Pixel Code (「필수만 허용」을 고른 방문자와 관리자 화면에서는 불러오지 않음) */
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
