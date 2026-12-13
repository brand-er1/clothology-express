import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ThanksGuard } from "@/components/ThanksGuard";
import { LineButton } from "@/components/Cta";
import { LineQr } from "@/components/LineQr";
import { siteConfig, lineEnabled } from "@/lib/config";

export const metadata: Metadata = { title: "お問い合わせありがとうございます｜BRAND-ER", robots: { index: false, follow: false } };

export default function Thanks() {
  const line = lineEnabled();
  return (
    <main className="min-h-screen bg-ivory">
      <header className="border-b border-line bg-paper">
        <div className="wrap flex h-[60px] items-center gap-2.5">
          <Link href="/" className="flex items-center gap-2.5"><Image src="/img/logo.png" alt="" width={22} height={26} /><span className="font-en text-[17px] font-bold">BRAND-ER</span></Link>
        </div>
      </header>
      <div className="wrap max-w-[760px] py-16 md:py-24">
        <ThanksGuard>
          <p className="label">Thank you</p>
          <h1 className="mt-4 text-[26px] font-bold leading-[1.6] tracking-jp md:text-[34px]">お問い合わせ<br className="md:hidden" />ありがとうございます。</h1>
          <p className="lead mt-6">内容を確認のうえ、担当者よりご連絡いたします。{line && <><br />LINEで友だち追加していただくと、よりスムーズにご相談いただけます。</>}</p>

          {line ? (
            <section className="mt-12 border border-ink bg-white p-6 md:p-10" aria-labelledby="line-h">
              <h2 id="line-h" className="text-[18px] font-bold">LINEで相談をスムーズに</h2>
              <p className="mt-3 text-[14px] leading-[1.9] text-sub">BRAND-ER 公式LINEを友だち追加すると、デザイン画像や参考写真、仕様、ご予算などをトークで気軽にお送りいただけます。追加後、フォームでご入力いただいたお名前をお送りください。</p>
              <div className="mt-8 flex flex-col items-center gap-6 sm:flex-row">
                <div className="border border-line p-3"><LineQr size={150} /></div>
                <div className="flex w-full flex-col gap-3">
                  <LineButton location="thanks" className="btn-line w-full">LINEで友だち追加する</LineButton>
                  {siteConfig.lineId && <p className="text-center text-[13px] text-sub">LINE ID：<span className="font-bold text-ink">{siteConfig.lineId}</span></p>}
                  <p className="text-center text-[12px] text-sub sm:text-left">スマートフォンの方はボタンを、PCの方はQRコードをLINEアプリで読み取ってください。</p>
                </div>
              </div>
            </section>
          ) : (
            <p className="mt-10 border-t border-line pt-6 text-[14px] leading-relaxed text-sub">追加の資料がある場合は、担当者からのご連絡の際にお送りください。</p>
          )}

          <ul className="mt-12 grid gap-3 border-t border-line pt-6 text-[13px] leading-relaxed text-sub">
            <li>・ご連絡は、ご入力いただいたメールアドレス（またはLINE・お電話）宛てにお送りします。</li>
            <li>・迷惑メールフォルダに振り分けられる場合がありますので、あわせてご確認ください。</li>
          </ul>
          <Link href="/" className="btn-outline mt-10">トップページへ戻る</Link>
        </ThanksGuard>
      </div>
    </main>
  );
}
