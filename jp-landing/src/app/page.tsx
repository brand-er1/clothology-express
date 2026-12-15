import Image from "next/image";
import Link from "next/link";
import { CtaLink, LineButton } from "@/components/Cta";
import { InquiryForm } from "@/components/InquiryForm";
import { StickyBar } from "@/components/StickyBar";
import { LineQr } from "@/components/LineQr";
import { ConsentSettingsLink } from "@/components/ConsentBanner";
import { siteConfig, lineEnabled } from "@/lib/config";

const FAQ: [string, string][] = [
  ["最小注文数量は何着からですか？", "韓国国内での自社制作は20着から対応しています。ただし、アイテムや生地、加工内容によって最小数量は異なります。ご希望の数量をお知らせいただければ、対応可能な方法をご提案します。"],
  ["デザインがなくても相談できますか？", "はい、ご相談いただけます。参考画像や手書きのラフ、「こんな雰囲気の服を作りたい」というイメージからでも、担当者と一緒にデザインと仕様を具体化していきます。"],
  ["サンプル制作は可能ですか？", "はい、可能です。量産前にサンプルでシルエットや生地感、縫製を確認し、必要に応じて修正します。サンプルの費用と期間はアイテムや仕様によって異なるため、お見積もりの際にご案内します。"],
  ["韓国の生地を使用できますか？", "はい。韓国の生地・副資材の中から、用途やご予算、ご希望の風合いに合わせてご提案します。"],
  ["オリジナルのタグは作れますか？", "はい。ブランドネーム、洗濯表示タグ、下げ札（ハンギングタグ）など、ブランドに合わせて制作できます。"],
  ["日本への配送は可能ですか？", "はい、完成した商品は日本のご指定先へお届けします。配送方法や送料、関税などの諸費用は、数量や梱包サイズによって異なるため、お見積もりの際に個別にご案内します。"],
  ["制作期間はどのくらいですか？", "アイテム、数量、生地の手配状況、サンプルの修正回数などによって異なります。ご希望の納期をお知らせいただければ、お見積もりの際におおよそのスケジュールをご案内します。"],
  ["見積もりに費用はかかりますか？", "ご相談とお見積もりは無料です。サンプル制作など費用が発生する工程に進む場合は、事前に金額をご案内し、ご了承いただいてから進めます。"],
  ["支払い方法を教えてください。", "お支払い方法とお支払いの時期は、ご注文の内容に応じてお見積もりの際にご案内します。"],
  ["日本語で相談できますか？", "はい、日本語でお問い合わせいただけます。ご相談の進め方（LINE・メールなど）や日本語でのサポート範囲については、ご相談内容に応じてご案内します。"]
];

const SERVICES = [
  { no: "01", t: "オリジナルアパレル制作・OEM", d: "生地選びからパターン、サンプル、量産まで。イメージ通りの一着をゼロからつくります。", list: ["生地の選定", "パターン制作", "サンプル制作", "オリジナルタグ・ネーム", "刺繍・プリント加工", "小ロット生産", "量産・品質管理"], cta: "オリジナルウェアの制作相談", type: "original" },
  { no: "02", t: "オリジナルプリント・チームウェア制作", d: "既製のウェアにロゴやデザインをプリント・刺繍。チームやイベント用のウェアに。", list: ["オリジナルTシャツ", "パーカー・スウェット", "チームウェア", "学園祭・サークルウェア", "企業ユニフォーム", "イベントグッズ"], cta: "チームウェアの制作相談", type: "teamwear" }
];

export default function Page() {
  const line = lineEnabled();
  const jsonLd = [
    { "@context": "https://schema.org", "@type": "Organization", name: "BRAND-ER", alternateName: "ブランダー", url: siteConfig.siteUrl, logo: `${siteConfig.siteUrl}/img/logo.png`, sameAs: [siteConfig.brand.koreaSite] },
    { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: FAQ.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) }
  ];
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-line bg-paper/95 backdrop-blur">
        <div className="wrap flex h-[60px] items-center gap-6 md:h-[68px]">
          <Link href="/" className="flex items-center gap-2.5" aria-label="BRAND-ER トップ">
            <Image src="/img/logo.png" alt="" width={22} height={26} priority />
            <span className="font-en text-[17px] font-bold tracking-[0.04em]">BRAND-ER</span>
            <span className="hidden text-[11px] text-sub sm:inline">ブランダー</span>
          </Link>
          <nav aria-label="ページ内メニュー" className="ml-auto hidden gap-7 text-[13px] text-sub lg:flex">
            <a href="#services" className="hover:text-ink">サービス</a><a href="#contact" className="hover:text-ink">無料相談</a><a href="#faq" className="hover:text-ink">よくある質問</a>
          </nav>
          <CtaLink location="header" className="btn-primary ml-auto min-h-[40px] px-4 text-[13px] lg:ml-0">無料相談</CtaLink>
        </div>
      </header>

      <main>
        {/* HERO */}
        <section className="border-b border-line">
          <div className="grid md:grid-cols-[1.05fr_0.95fr]">
            <div className="flex flex-col justify-center px-5 pb-10 pt-10 md:py-20 md:pl-[max(32px,calc((100vw-1200px)/2+32px))] md:pr-12">
              <p className="label">Korean Apparel OEM</p>
              <h1 className="mt-5 text-[30px] font-bold leading-[1.5] tracking-jp sm:text-[38px] md:text-[44px] lg:text-[50px]">
                あなたのアイデアを、<br />韓国のものづくりで<br /><span className="text-burgundy">カタチに。</span>
              </h1>
              <p className="lead mt-6 max-w-[520px]">
                オリジナルアパレルの企画から生地選び、サンプル制作、量産まで。<br className="hidden md:block" />
                BRAND-ERなら、初めての服づくりもスムーズに進められます。
              </p>
              <ul className="mt-8 grid grid-cols-2 border-l border-t border-line text-[13px] font-bold md:text-[14px]">
                {["韓国アパレルOEM", "小ロット20着から対応可能", "生地・パターン・縫製まで一括サポート", "初めてのブランド立ち上げにも対応", "チームウェア・ユニフォームも制作可能"].map((t, i) => (
                  <li key={t} className={`flex items-center gap-2 border-b border-r border-line px-3 py-3.5 leading-snug ${i === 4 ? "col-span-2" : ""}`}><span className="h-1.5 w-1.5 shrink-0 bg-burgundy" aria-hidden />{t}</li>
                ))}
              </ul>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <CtaLink location="hero" className="btn-primary sm:min-w-[220px]">無料で制作相談する</CtaLink>
                <LineButton location="hero" className="btn-line sm:min-w-[200px]">LINEで相談する</LineButton>
              </div>
              <p className="mt-4 text-[12px] text-sub">※ 韓国国内での自社制作は20着から。最小数量はアイテムにより異なります。</p>
            </div>
            <div className="relative min-h-[380px] bg-black md:min-h-0">
              <Image src="/img/zip-hoodie-black.webp" alt="ストライプのジップパーカー" fill priority sizes="(max-width:768px) 100vw, 48vw" className="object-contain object-[40%_50%] p-[6%] pr-[22%]" />
              <div className="absolute bottom-[6%] right-[5%] w-[34%] max-w-[230px] border border-[#2b2627] bg-black">
                <div className="relative aspect-square"><Image src="/img/zip-hoodie-orange.webp" alt="カラー違いのジップパーカー（背面プリント）" fill sizes="230px" className="object-cover" /></div>
                <p className="border-t border-[#2b2627] px-2.5 py-1.5 font-en text-[10px] tracking-[0.16em] text-[#a39b9d]">COLOR / BACK PRINT</p>
              </div>
              <p className="absolute left-5 top-5 font-en text-[10px] tracking-[0.2em] text-[#8f8689]">FABRIC · PATTERN · SAMPLE · PRODUCTION</p>
            </div>
          </div>
        </section>

        {/* SERVICES */}
        <section className="py-16 md:py-24" id="services">
          <div className="wrap">
            <p className="label">Service</p>
            <h2 className="h2 mt-4">ふたつの制作サービス</h2>
            <div className="mt-10 grid gap-px border border-ink bg-ink md:grid-cols-2">
              {SERVICES.map((sv) => (
                <article key={sv.no} className="flex flex-col bg-white p-6 md:p-10">
                  <p className="font-en text-[11px] tracking-[0.2em] text-burgundy">SERVICE {sv.no}</p>
                  <h3 className="mt-3 text-[20px] font-bold leading-snug md:text-[23px]">{sv.t}</h3>
                  <p className="mt-3 text-[14px] leading-[1.9] text-sub">{sv.d}</p>
                  <p className="mt-4 text-[13px] leading-[1.9]">{sv.list.join("・")}</p>
                  <CtaLink location={`service_${sv.no}`} preset={{ productionType: sv.type }} className="btn-outline mt-7 self-start">{sv.cta} →</CtaLink>
                </article>
              ))}
            </div>
            <p className="mt-6 text-[13px] leading-relaxed text-sub">トップス・ボトムス・アウター・ユニフォームなど、アパレルの全カテゴリーに対応しています。韓国国内での自社制作は20着から（アイテムにより異なります）。</p>
          </div>
        </section>

        {/* CONTACT */}
        <section className="bg-ivory py-20 md:py-28" id="contact">
          <div className="wrap grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
            <div className="lg:sticky lg:top-24 lg:self-start">
              <p className="label">Contact</p>
              <h2 className="h2 mt-4">まずは無料で<br />ご相談ください。</h2>
              <p className="lead mt-6">デザインが決まっていなくても大丈夫です。<br />ご希望の数量やご予算に合わせて、最適な制作方法をご提案します。</p>
              <ul className="mt-8 grid gap-3 border-t border-line pt-6 text-[14px]">
                <li className="flex gap-3"><span className="font-en text-burgundy">—</span>必須項目は4つだけ。1分ほどで送信できます。</li>
                <li className="flex gap-3"><span className="font-en text-burgundy">—</span>ご相談・お見積もりは無料です。</li>
                <li className="flex gap-3"><span className="font-en text-burgundy">—</span>デザイン画や参考写真がなくてもご相談いただけます。</li>
              </ul>
              {line ? (
                <div className="mt-10 border border-ink bg-white p-6" id="line">
                  <p className="text-[15px] font-bold">LINEでも相談できます</p>
                  <p className="mt-2 text-[13px] leading-relaxed text-sub">ID検索ができない場合は、下のボタンまたはQRコードから BRAND-ER 公式LINEを友だち追加してください。{siteConfig.lineId && <><br />LINE ID：<span className="font-bold text-ink">{siteConfig.lineId}</span></>}</p>
                  <div className="mt-5 flex items-center gap-5">
                    <div className="hidden shrink-0 border border-line p-2 sm:block"><LineQr size={112} /></div>
                    <LineButton location="contact_box" className="btn-line flex-1">LINEで友だち追加する</LineButton>
                  </div>
                </div>
              ) : null}
            </div>
            <InquiryForm />
          </div>
        </section>

        {/* FAQ */}
        <section className="py-20 md:py-28" id="faq">
          <div className="wrap grid gap-10 lg:grid-cols-[0.7fr_1.3fr] lg:gap-16">
            <div>
              <p className="label">FAQ</p>
              <h2 className="h2 mt-4">よくあるご質問</h2>
              <p className="lead mt-6">ここにないご質問も、お問い合わせフォームやLINEからお気軽にどうぞ。</p>
            </div>
            <div className="border-t border-ink">
              {FAQ.map(([q, a]) => (
                <details key={q} className="group border-b border-line">
                  <summary className="flex cursor-pointer list-none items-start gap-4 py-5 text-[15px] font-bold leading-relaxed md:text-[16px] [&::-webkit-details-marker]:hidden">
                    <span className="font-en text-burgundy">Q</span><span className="flex-1">{q}</span>
                    <span className="relative mt-1.5 h-3 w-3 shrink-0" aria-hidden><span className="absolute left-0 top-1/2 h-px w-3 bg-ink" /><span className="absolute left-1/2 top-0 h-3 w-px bg-ink transition-transform group-open:scale-y-0" /></span>
                  </summary>
                  <p className="pb-6 pl-8 pr-6 text-[14px] leading-[2] text-sub">{a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

      </main>

      <footer className="bg-ink pb-28 pt-12 text-[12px] leading-[2] text-[#a59c9e] md:pb-12">
        <div className="wrap">
          <p className="flex items-center gap-2 text-[14px] font-bold text-white"><Image src="/img/logo-white.png" alt="" width={16} height={19} />BRAND-ER（ブランダー）</p>
          <p className="mt-3">{siteConfig.company.name}／代表 {siteConfig.company.representative}／{siteConfig.company.bizNo}<br />所在地：{siteConfig.company.address}</p>
          <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1"><Link href="/privacy" className="underline underline-offset-4">プライバシーポリシー</Link><ConsentSettingsLink /><a href={siteConfig.brand.koreaSite} className="underline underline-offset-4" target="_blank" rel="noopener">BRAND-ER 公式サイト（韓国語）</a></p>
          <p className="mt-4 font-en text-[11px]">© BRAND-ER. All rights reserved.</p>
        </div>
      </footer>
      <StickyBar />
    </>
  );
}
