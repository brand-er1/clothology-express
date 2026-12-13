import Image from "next/image";
import Link from "next/link";
import { CtaLink, LineButton } from "@/components/Cta";
import { ItemGrid } from "@/components/ItemGrid";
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

const STEPS: { no: string; t: string; d: string }[] = [
  { no: "01", t: "無料相談", d: "作りたい服のイメージ、数量、ご予算、ご希望の納期をお伺いします。" },
  { no: "02", t: "お見積もり", d: "生地・加工・生産条件をもとに、お見積もりをご案内します。" },
  { no: "03", t: "生地・デザインの決定", d: "生地、デザイン、副資材、制作仕様を一緒に確定します。" },
  { no: "04", t: "サンプル制作", d: "サンプルを制作し、シルエットや仕上がりを確認・修正します。" },
  { no: "05", t: "量産・品質管理", d: "確定したサンプルを基準に生産し、検品を行います。" },
  { no: "06", t: "日本への発送", d: "完成した商品を、日本のご指定先へお届けします。" }
];

const STEP_ICONS = [
  <path key="1" d="M10 14h44v28H30l-10 8v-8H10z M20 24h24 M20 32h16" />,
  <path key="2" d="M16 8h32v48H16z M22 16h20v8H22z M22 32h4 M30 32h4 M38 32h4 M22 40h4 M30 40h4 M38 40h4 M22 48h20" />,
  <path key="3" d="M8 20c8-6 16 6 24 0s16 6 24 0v24c-8 6-16-6-24 0s-16-6-24 0z M8 32c8-6 16 6 24 0s16 6 24 0" />,
  <path key="4" d="M18 10l-8 10 6 6v28h32V26l6-6-8-10-8 5h-12z M24 30h16 M24 38h16" />,
  <path key="5" d="M8 50h48 M14 50V24h30a8 8 0 0 1 8 8v4H30v14 M38 36v8 M34 44h8" />,
  <path key="6" d="M6 20h32v24H6z M38 28h10l8 8v8H38 M14 48a4 4 0 1 0 0 .1 M46 48a4 4 0 1 0 0 .1" />
];

const PROCESS: { img: string; step: string; t: string; d: string; alt: string }[] = [
  { img: "process-quote", step: "STEP 02", t: "お見積もり", d: "アイテム・数量・生地・加工内容をもとに、制作費用をご案内します。", alt: "オンラインで制作見積もりを依頼する画面" },
  { img: "process-pattern", step: "STEP 04", t: "パターン・サンプル制作", d: "パターンを作成し、サンプルでシルエットや仕上がりを確認します。", alt: "パターン作業とサンプルジャケットが並ぶ作業室" },
  { img: "process-qc", step: "STEP 05–06", t: "検品・梱包・発送", d: "縫製・サイズ・副資材などを検品し、梱包して日本へお届けします。", alt: "完成したジャケットを検品している様子" }
];

const BEFORE = ["生地屋", "副資材店", "パターン室", "サンプル室", "縫製工場", "プリント・刺繍工場"];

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
            <a href="#services" className="hover:text-ink">サービス</a><a href="#items" className="hover:text-ink">制作アイテム</a>
            <a href="#flow" className="hover:text-ink">制作の流れ</a><a href="#faq" className="hover:text-ink">よくある質問</a>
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
                {["韓国アパレルOEM", "小ロット20着から対応可能", "生地・パターン・縫製まで一括サポート", "初めてのブランド立ち上げにも対応"].map((t) => (
                  <li key={t} className="flex items-center gap-2 border-b border-r border-line px-3 py-3.5 leading-snug"><span className="h-1.5 w-1.5 shrink-0 bg-burgundy" aria-hidden />{t}</li>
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

        {/* PROBLEM */}
        <section className="bg-ivory py-20 md:py-28" id="problem">
          <div className="wrap">
            <p className="label">Problem</p>
            <h2 className="h2 mt-4">服づくり、<br className="md:hidden" />こんなお悩みはありませんか？</h2>
            <ul className="mt-10 grid border-t border-ink md:grid-cols-2">
              {["どの工場に依頼すればいいかわからない。", "最低発注数量が多すぎる。", "生地や縫製の専門知識がない。", "制作費用がわかりにくい。", "サンプル制作や工場とのやり取りが大変。", "韓国で服を作りたいけれど、依頼方法がわからない。"].map((t, i) => (
                <li key={t} className="flex items-baseline gap-4 border-b border-line py-5 md:odd:pr-10 md:even:pl-10">
                  <span className="shrink-0 font-en text-[12px] text-burgundy">{String(i + 1).padStart(2, "0")}</span>
                  <span className="text-[16px] font-bold leading-relaxed md:text-[17px]">{t}</span>
                </li>
              ))}
            </ul>

            <div className="mt-16 grid gap-px border border-ink bg-ink md:grid-cols-2">
              <div className="bg-paper p-6 md:p-10">
                <p className="font-en text-[11px] tracking-[0.2em] text-sub">BEFORE</p>
                <p className="mt-2 text-[17px] font-bold">それぞれの業者に、個別に連絡が必要</p>
                <div className="mt-8 grid grid-cols-[auto_1fr] items-center gap-x-4">
                  <div className="flex h-20 w-20 items-center justify-center border border-ink text-[13px] font-bold">お客様</div>
                  <ul className="grid grid-cols-2 gap-2">
                    {BEFORE.map((b) => <li key={b} className="relative border border-dashed border-[#b9b0a6] px-2 py-2.5 text-center text-[12px] text-sub before:absolute before:-left-4 before:top-1/2 before:h-px before:w-4 before:bg-[#b9b0a6]">{b}</li>)}
                  </ul>
                </div>
                <p className="mt-6 text-[13px] leading-relaxed text-sub">工場探し・仕様の説明・日程調整を、お客様がすべて担うことに。</p>
              </div>
              <div className="bg-white p-6 md:p-10">
                <p className="font-en text-[11px] tracking-[0.2em] text-burgundy">AFTER</p>
                <p className="mt-2 text-[17px] font-bold">BRAND-ERがひとつの窓口に</p>
                <div className="mt-8 flex flex-col items-stretch gap-0 sm:flex-row sm:items-center sm:gap-3">
                  <div className="flex h-14 items-center justify-center border border-ink text-[13px] font-bold sm:h-20 sm:w-20 sm:shrink-0">お客様</div>
                  <span className="mx-auto h-5 w-px bg-ink sm:mx-0 sm:h-px sm:w-6" aria-hidden />
                  <div className="flex h-14 items-center justify-center bg-burgundy px-4 font-en text-[14px] font-bold tracking-[0.06em] text-white sm:h-20 sm:shrink-0">BRAND-ER</div>
                  <span className="mx-auto h-5 w-px bg-burgundy sm:mx-0 sm:h-px sm:w-6" aria-hidden />
                  <ul className="grid min-w-0 grid-cols-2 gap-1 text-[12px] sm:flex-1 sm:grid-cols-1">
                    {["生地・副資材", "パターン・サンプル", "縫製・加工", "検品・発送"].map((x) => <li key={x} className="border-l-2 border-burgundy bg-burgundy-soft px-2 py-1.5 font-bold text-burgundy">{x}</li>)}
                  </ul>
                </div>
                <p className="mt-6 text-[13px] leading-relaxed text-sub">生地選びから最終生産まで、担当者がまとめて管理します。</p>
              </div>
            </div>
            <p className="mt-12 text-center text-[22px] font-bold tracking-jp md:text-[30px]">複雑な服づくりを、<span className="inline-block text-burgundy">もっとシンプルに。</span></p>
          </div>
        </section>

        {/* SERVICES */}
        <section className="py-20 md:py-28" id="services">
          <div className="wrap">
            <p className="label">Service</p>
            <div className="mt-4 grid gap-6 md:grid-cols-2 md:items-end">
              <h2 className="h2">目的に合わせて選べる、<br />ふたつの制作サービス</h2>
              <p className="lead">ゼロから服をつくるか、既製品にロゴやデザインを加えるか。ご希望に合わせて最適な方法をご提案します。</p>
            </div>

            <div className="mt-12 grid gap-px border border-ink bg-ink lg:grid-cols-2">
              {[
                { no: "01", en: "ORIGINAL APPAREL / OEM", t: "オリジナルアパレル制作・OEM", d: "生地からデザイン、シルエット、パターン、タグ、副資材まで。お客様のイメージ通りの一着をゼロからつくります。", list: ["生地の選定", "パターン制作", "サンプル制作", "オリジナルタグ・ネーム制作", "刺繍・プリント加工", "小ロット生産", "量産・品質管理"], who: "アパレルブランド、ネットショップ、デザイナー、ブランド立ち上げをお考えの方", cta: "オリジナルウェアの制作相談", type: "original", img: "/img/burgundy-leather-jacket.webp", bg: "bg-ivory", fit: "object-contain p-[10%]" },
                { no: "02", en: "PRINT / TEAMWEAR", t: "オリジナルプリント・チームウェア制作", d: "既製のウェアに、ロゴやグラフィック、刺繍を加えて仕上げます。チームやイベント用のウェアをスピーディーに。", list: ["オリジナルTシャツ", "パーカー・スウェット", "チームウェア", "学園祭・サークルウェア", "企業ユニフォーム", "イベントグッズ", "刺繍・プリント加工"], who: "大学生、スポーツチーム、企業、サークル、イベント運営の方", cta: "チームウェアの制作相談", type: "teamwear", img: "/img/zip-hoodie-orange.webp", bg: "bg-black", fit: "object-cover" }
              ].map((s) => (
                <article key={s.no} className="flex flex-col bg-white">
                  <div className={`relative aspect-[16/10] ${s.bg}`}><Image src={s.img} alt={s.t} fill sizes="(max-width:1024px) 100vw, 600px" className={s.fit} /></div>
                  <div className="flex flex-1 flex-col p-6 md:p-10">
                    <p className="font-en text-[11px] tracking-[0.2em] text-burgundy">SERVICE {s.no} — {s.en}</p>
                    <h3 className="mt-3 text-[21px] font-bold leading-snug md:text-[24px]">{s.t}</h3>
                    <p className="mt-4 text-[14px] leading-[1.9] text-sub">{s.d}</p>
                    <ul className="mt-6 grid grid-cols-2 gap-x-4 border-t border-line text-[14px]">
                      {s.list.map((x) => <li key={x} className="border-b border-line py-2.5">{x}</li>)}
                    </ul>
                    <p className="mt-6 text-[13px] leading-relaxed"><span className="mr-2 font-bold">こんな方におすすめ</span><span className="text-sub">{s.who}</span></p>
                    <CtaLink location={`service_${s.no}`} preset={{ productionType: s.type }} className="btn-outline mt-8 self-start">{s.cta} →</CtaLink>
                  </div>
                </article>
              ))}
            </div>

            {/* 比較 */}
            <div className="mt-16">
              <h3 className="text-[18px] font-bold">ふたつのサービスの違い</h3>
              <div className="mt-5 overflow-x-auto">
                <table className="w-full min-w-[620px] border-collapse text-left text-[14px]">
                  <caption className="sr-only">オリジナルアパレル制作とプリント・チームウェア制作の比較</caption>
                  <thead><tr className="border-y border-ink"><th scope="col" className="w-[22%] py-3 pr-4 font-normal text-sub">　</th><th scope="col" className="py-3 pr-4">01 オリジナルアパレル制作</th><th scope="col" className="py-3">02 プリント・チームウェア</th></tr></thead>
                  <tbody>
                    {[
                      ["ベースとなる服", "生地からゼロで制作", "既製のウェアを使用"],
                      ["自由度", "生地・シルエット・サイズ・タグまで自由に設計", "ボディの色・型を選び、ロゴやデザインを加工"],
                      ["パターン・サンプル", "あり", "基本的に不要（仕様により確認サンプルあり）"],
                      ["向いている用途", "ブランドの商品、販売用アイテム", "チーム・サークル・企業・イベント用ウェア"],
                      ["最小数量", "韓国国内の自社制作は20着から（アイテムにより異なります）", "アイテム・加工方法によりご案内"]
                    ].map(([k, a, b]) => (
                      <tr key={k} className="border-b border-line align-top"><th scope="row" className="py-3.5 pr-4 font-bold">{k}</th><td className="py-3.5 pr-4 text-sub">{a}</td><td className="py-3.5 text-sub">{b}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </section>

        {/* ITEMS */}
        <section className="border-t border-line bg-ivory py-20 md:py-28" id="items">
          <div className="wrap">
            <p className="label">Items</p>
            <div className="mt-4 grid gap-6 md:grid-cols-2 md:items-end">
              <h2 className="h2">アパレルの<br className="md:hidden" />全カテゴリーに対応</h2>
              <p className="lead">トップスからボトムス、アウター、ユニフォームまで制作できます。アイテムを選ぶと、お問い合わせフォームに自動で反映されます。</p>
            </div>
            <ItemGrid />
          </div>
        </section>

        {/* WORKS */}
        <section className="py-20 md:py-28" id="works">
          <div className="wrap">
            <p className="label">Works</p>
            <div className="mt-4 grid gap-6 md:grid-cols-2 md:items-end">
              <h2 className="h2">生地から、完成品まで</h2>
              <p className="lead">BRAND-ERが取り扱う生地と、これまでに制作したアイテムの一例です。</p>
            </div>
            <div className="mt-12 grid grid-cols-3 gap-px border border-line bg-line md:grid-cols-6">
              {[["cotton-jersey-heavy", "ヘビーコットン天竺"], ["french-terry", "裏毛（フレンチテリー）"], ["cotton-twill", "コットンツイル"], ["denim", "デニム"], ["cotton-rib", "コットンリブ"], ["woven-nylon", "ナイロン"]].map(([f, n]) => (
                <figure key={f} className="m-0 bg-white">
                  <div className="relative aspect-square"><Image src={`/img/fabric-${f}.webp`} alt={n} fill sizes="(max-width:768px) 33vw, 200px" className="object-cover" /></div>
                  <figcaption className="px-2 py-2 text-[11px] text-sub">{n}</figcaption>
                </figure>
              ))}
            </div>
            <div className="mt-6 grid grid-cols-2 gap-px border border-line bg-line md:grid-cols-4">
              {[["burgundy-leather-jacket", "レザージャケット"], ["work-jacket", "ワークジャケット"], ["technical-shell", "テクニカルシェル"], ["camo-henley", "ヘンリーネック"]].map(([f, n]) => (
                <figure key={f} className="m-0 bg-paper">
                  <div className="relative aspect-[4/5]"><Image src={`/img/${f}.webp`} alt={n} fill sizes="(max-width:768px) 50vw, 300px" className="object-contain p-[12%]" /></div>
                  <figcaption className="border-t border-line bg-white px-3 py-2.5 text-[13px] font-bold">{n}</figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>

        {/* PROCESS */}
        <section className="border-t border-line bg-ivory py-20 md:py-28" id="process">
          <div className="wrap">
            <p className="label">Process</p>
            <div className="mt-4 grid gap-6 md:grid-cols-2 md:items-end">
              <h2 className="h2">見積もりから検品まで、<br />担当者がつなぎます</h2>
              <p className="lead">お見積もり、パターン・サンプル、検品・梱包まで。工程ごとに担当者が確認しながら進めます。</p>
            </div>
            <div className={`mt-12 grid gap-px border border-line bg-line sm:grid-cols-2 ${PROCESS.length >= 4 ? "lg:grid-cols-4" : "lg:grid-cols-3"}`}>
              {PROCESS.map((p) => (
                <figure key={p.img} className="m-0 bg-white">
                  <div className="relative aspect-[4/3]"><Image src={`/img/${p.img}.webp`} alt={p.alt} fill sizes="(max-width:640px) 100vw, (max-width:1024px) 50vw, 400px" className="object-cover" /></div>
                  <figcaption className="px-5 py-5">
                    <span className="font-en text-[11px] tracking-[0.18em] text-burgundy">{p.step}</span>
                    <span className="mt-1.5 block text-[16px] font-bold">{p.t}</span>
                    <span className="mt-2 block text-[13px] leading-[1.8] text-sub">{p.d}</span>
                  </figcaption>
                </figure>
              ))}
            </div>
            <p className="mt-4 text-[12px] text-sub">※ 写真はイメージです。</p>
          </div>
        </section>

        {/* FLOW */}
        <section className="border-t border-ink bg-ink py-20 text-white md:py-28" id="flow">
          <div className="wrap">
            <p className="label text-[#e3a6b3]">Flow</p>
            <h2 className="h2 mt-4">ご相談から納品までの流れ</h2>
            <ol className="mt-12 grid gap-px bg-[#3a3436] md:grid-cols-3">
              {STEPS.map((s, i) => (
                <li key={s.no} className="bg-ink p-6 md:p-8">
                  <div className="flex items-center justify-between">
                    <span className="font-en text-[12px] tracking-[0.2em] text-[#e3a6b3]">STEP {s.no}</span>
                    <svg viewBox="0 0 64 64" className="h-10 w-10 text-[#cfc6c8]" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>{STEP_ICONS[i]}</svg>
                  </div>
                  <h3 className="mt-6 text-[19px] font-bold">{s.t}</h3>
                  <p className="mt-3 text-[14px] leading-[1.9] text-[#bdb4b6]">{s.d}</p>
                </li>
              ))}
            </ol>
            <p className="mt-8 text-[13px] leading-relaxed text-[#bdb4b6]">※ 既製品へのプリント・刺繍の場合は、パターン制作やサンプル制作など一部の工程を省略できることがあります。<br />※ 期間・費用はアイテムや数量、仕様によって異なります。お見積もりの際にご案内します。</p>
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
                <li className="flex gap-3"><span className="font-en text-burgundy">—</span>参考画像は手書きのラフでもOKです。</li>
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

        <section className="bg-burgundy py-16 text-center text-white md:py-20">
          <div className="wrap">
            <p className="text-[22px] font-bold leading-relaxed tracking-jp md:text-[30px]">あなたのブランドの一着を、<br className="md:hidden" />韓国でつくりませんか。</p>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <CtaLink location="closing" className="btn bg-white text-burgundy hover:bg-burgundy-soft sm:min-w-[240px]">無料で制作相談する</CtaLink>
              <LineButton location="closing" className="btn-line sm:min-w-[200px]">LINEで相談する</LineButton>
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
