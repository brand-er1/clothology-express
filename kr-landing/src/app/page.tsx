import Image from "next/image";
import Link from "next/link";
import { CtaLink, KakaoButton, TelLink } from "@/components/Cta";
import { InquiryForm } from "@/components/InquiryForm";
import { StickyBar } from "@/components/StickyBar";
import { ConsentSettingsLink } from "@/components/ConsentBanner";
import { HeroSlider } from "@/components/home/HeroSlider";
import { SegmentTabs } from "@/components/home/SegmentTabs";
import { FactorIcon } from "@/components/home/FactorIcon";
import { BudgetPlanner } from "@/components/home/BudgetPlanner";
import { TeamwearCatalog } from "@/components/home/TeamwearCatalog";
import { siteConfig, kakaoEnabled } from "@/lib/config";

// 제작 가이드(FAQ). 확정되지 않은 비용·기간은 상담 후 안내
const FAQ: [string, string][] = [
  ["최소 몇 장부터 생산할 수 있나요?", "국내 생산은 20장, 중국 생산은 100장, 일본 생산은 200장부터 제작할 수 있습니다. 품목, 원단, 생산업체에 따라 최소 수량은 달라질 수 있습니다."],
  ["예산이 정해져 있는데 맞춰서 만들 수 있나요?", "브랜더의 핵심 서비스입니다. 총 예산과 희망 수량을 알려주시면 원단, 봉제 공임, 부자재, 후가공, 생산 국가를 조율해 예산 안에서 가능한 사양을 제안해 드립니다."],
  ["디자인 시안이 없어도 생산을 맡길 수 있나요?", "네. 참고 이미지나 아이디어만 있어도 상담을 시작할 수 있고, 브랜더 AI 디자인 플랫폼으로 시안을 먼저 만든 뒤 개발을 진행할 수도 있습니다."],
  ["브랜드 자체 제작과 기성품 단체복은 무엇이 다른가요?", "판매를 위한 자체 제작 의류는 원단·패턴부터 새로 만드는 브랜드 의류 생산·납품 서비스로 진행합니다. 기성품 단체복은 기성 의류에 로고나 단체명을 나염·자수·DTF 전사로 넣는 비판매용 단체 의류 서비스입니다."],
  ["원단을 직접 선택할 수 있나요?", "네. 국내·중국·일본의 원단과 부자재를 제안해 드리며, 촉감·두께·가격을 비교해 직접 선택하실 수 있습니다."],
  ["샘플 제작 비용과 기간은 어떻게 되나요?", "샘플 비용은 품목, 원단, 디테일 난이도에 따라 달라지며, 상담 시 디자인을 확인한 뒤 비용과 일정을 먼저 안내하고 동의하신 후에 진행합니다. 샘플 제작은 일반적으로 약 2~3주가 걸립니다."],
  ["생산대금을 선납하면 어떤 지원이 있나요?", "생산대금 100% 선납으로 진행하는 프로젝트는 계약 조건에 따라 샘플 개발과 생산 준비 과정에서 맞춤형 지원이 가능합니다. 세부 조건은 상담 시 안내해 드립니다."],
  ["국내 생산과 해외 생산의 차이는 무엇인가요?", "국내 생산은 20장부터 소량 생산이 가능하고 소통과 수정이 빠릅니다. 중국 생산은 100장부터 가능하며 수량이 많을수록 합리적인 단가로 대량 생산하기 좋습니다."],
  ["기존에 판매하던 상품을 리오더하거나 생산처를 옮길 수 있나요?", "네. 기존 샘플이나 작업지시서를 바탕으로 같은 품질로 재생산하며, 시즌·연간 단위의 지속적인 생산 공급 계약도 가능합니다. 타 브랜드의 디자인을 그대로 복제하는 제작은 진행하지 않습니다."],
  ["브랜드 라벨과 포장도 함께 제작하나요?", "네. 메인라벨, 케어라벨, 행택, 개별 포장까지 브랜드에 맞춰 함께 제작하고 검수 후 납품합니다."]
];

const NAV: [string, string][] = [["#about", "회사소개"], ["#apparel", "브랜드 생산·납품"], ["#teamwear", "기성품 단체복"], ["#budget", "예산 맞춤 제작"], ["#process", "제작 프로세스"], ["#portfolio", "제작 포트폴리오"], ["#ai", "AI 디자인"], ["#guide", "제작 가이드"], ["#contact", "상담 신청"]];
const STATS: [string, string][] = [["3,000+", "누적 고객 문의"], ["20장+", "국내 소량 생산 상담"], ["3개국", "생산 및 소싱 네트워크"], ["ONE-STOP", "의류 생산 솔루션"]];
const SERVICES = ["의류 OEM·ODM", "브랜드 자체 제작 의류", "시즌별 신상품 개발", "원단 및 부자재 소싱", "패턴 및 샘플 개발", "소량 및 대량 생산", "기존 상품 리오더", "브랜드 라벨 및 패키징", "품질 검수 및 납품", "지속적인 생산 공급 계약", "고객 예산에 맞춘 생산 설계"];
const ITEMS: [string, string][] = [["tee", "티셔츠"], ["longtee", "긴팔 티셔츠"], ["sweat", "맨투맨"], ["hood", "후드티·후드집업"], ["shirt", "셔츠"], ["pants", "팬츠"], ["skirt", "스커트"], ["dress", "원피스"], ["knit", "니트"], ["jacket", "자켓"], ["coat", "코트"], ["padding", "패딩"], ["sport", "스포츠웨어"]];
const FACTORS: [string, string, string][] = [["fabric", "원단 컨택 및 선정", "예산에 맞는 원단 대안 제시"], ["qty", "생산 수량 조율", "단가와 총액의 균형점"], ["sew", "봉제 공임", "공정 난이도에 따른 조정"], ["design", "디자인 및 디테일", "원가에 영향이 큰 요소 정리"], ["zip", "부자재", "지퍼·단추·라벨 사양"], ["print", "프린팅 및 후가공", "나염·자수·워싱 등"], ["factory", "국내외 생산 방식", "국내 소량 / 해외 대량 선택"]];
const STEPS: [string, string][] = [["상담", "예산·수량·일정 확인"], ["생산 설계", "예산 맞춤 사양 제안과 견적"], ["소싱", "원단·부자재 컨택과 선정"], ["패턴·샘플", "샘플 제작과 핏 수정"], ["생산", "국내외 공장 생산 관리"], ["검수·납품", "품질 검수 후 납품"], ["리오더", "재생산과 지속 공급"]];
const WEIGHTS: [string, string, number, string][] = [["브랜드 의류 생산 및 납품", "핵심 사업", 70, "OEM·ODM, 브랜드 자체 제작 의류, 시즌 신상품 개발, 리오더와 지속 공급 계약"], ["기성품 단체복 제작", "별도 사업", 20, "기업·학교·동아리·스포츠팀을 위한 비판매용 단체 의류"], ["AI 디자인 플랫폼", "기술 서비스", 10, "의류 기획과 제품 개발을 돕는 브랜더의 지원 도구"]];

export default function Page() {
  const kakao = kakaoEnabled();
  const jsonLd = [
    { "@context": "https://schema.org", "@type": "Organization", name: "브랜더 BRAND-ER", alternateName: ["브랜더", "BRAND-ER"], description: "패션 브랜드 및 기업을 대상으로 의류를 생산하고 납품하는 전문 기업", url: siteConfig.siteUrl, logo: `${siteConfig.siteUrl}/img/logo.png`, sameAs: [siteConfig.brand.mainSite], address: { "@type": "PostalAddress", streetAddress: siteConfig.company.address, addressCountry: "KR" }, ...(siteConfig.tel ? { telephone: siteConfig.tel } : {}),
      makesOffer: ["브랜드 의류 생산 및 납품 (OEM·ODM)", "예산 맞춤형 의류 생산", "패턴 및 샘플 개발", "기성품 단체복 제작"].map((name) => ({ "@type": "Offer", itemOffered: { "@type": "Service", name } })) },
    { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: FAQ.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) }
  ];
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-line bg-paper/95 backdrop-blur">
        <div className="wrap flex h-[60px] items-center gap-6 md:h-[64px]">
          <Link href="/" className="flex items-center gap-2.5" aria-label="브랜더 BRAND-ER 첫 화면">
            <Image src="/img/logo.png" alt="" width={22} height={26} priority />
            <span className="font-en text-[17px] font-bold tracking-[0.04em]">BRAND-ER</span>
            <span className="hidden text-[12px] text-sub sm:inline">브랜더</span>
          </Link>
          <CtaLink location="header" className="btn-primary ml-auto min-h-[40px] px-4 text-[14px]">상담 신청</CtaLink>
        </div>
        <nav aria-label="페이지 메뉴" className="wrap flex overflow-x-auto border-t border-line [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:justify-between">
          {NAV.map(([h, t]) => <a key={h} href={h} className="shrink-0 whitespace-nowrap px-3 py-2.5 text-[14px] text-sub hover:text-ink first:pl-0 lg:px-0">{t}</a>)}
        </nav>
      </header>

      <main>
        <HeroSlider />

        {/* 성과 */}
        <section aria-label="주요 성과" className="border-b border-line">
          <ul className="wrap grid grid-cols-2 md:grid-cols-4">
            {STATS.map(([n, t], i) => (
              <li key={t} className={`py-8 md:px-6 md:py-10 ${i % 2 ? "pl-5" : ""} ${i > 1 ? "border-t border-line md:border-t-0" : ""} ${i ? "md:border-l md:border-line" : ""} ${i === 1 || i === 3 ? "border-l border-line" : ""} md:first:pl-0`}>
                <b className="block font-en text-[30px] font-black leading-tight text-burgundy md:text-[42px]">{n}</b>
                <span className="text-[15px] text-sub">{t}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* 회사소개 */}
        <section id="about" className="scroll-mt-28 py-16 md:py-24">
          <div className="wrap grid gap-10 lg:grid-cols-2 lg:gap-16">
            <div>
              <p className="label">About</p>
              <h2 className="h2 mt-4">패션 브랜드와 기업을 위한<br />의류 생산·납품 전문 기업</h2>
              <p className="lead mt-6">브랜더는 단체복 업체도, 공장을 연결만 해 주는 중개 플랫폼도 아닙니다. 원단 컨택부터 패턴·샘플, 생산 관리, 품질 검수와 납품까지 직접 책임지는 의류 제조 파트너입니다. 브랜드가 디자인과 판매에 집중할 수 있도록 생산의 모든 과정을 브랜더가 맡습니다.</p>
            </div>
            <ul className="border-t-2 border-ink">
              {WEIGHTS.map(([t, tag, w, d]) => (
                <li key={t} className="grid gap-2 border-b border-line py-5">
                  <p className="flex justify-between gap-4"><b className="text-[18px]">{t}</b><span className="font-bold text-burgundy">{tag}</span></p>
                  <span className="block h-2 bg-line"><span className="block h-full bg-burgundy" style={{ width: `${w}%` }} /></span>
                  <p className="text-[15px] text-sub">{d}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* BUSINESS 01 */}
        <section id="apparel" className="scroll-mt-28 bg-ivory py-16 md:py-24">
          <div className="wrap">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="label">Business 01 · Apparel Manufacturing &amp; Supply</p>
                <h2 className="h2 mt-4">브랜드는 당신이,<br />생산은 브랜더가.</h2>
                <p className="lead mt-5 max-w-[720px]">예비 브랜드 창업자부터 기존 패션 브랜드, 중대형 패션 기업까지 판매용 의류의 기획, 개발, 생산 및 납품을 지원합니다. 브랜드 자체 제작 의류도 이 서비스에서 진행합니다.</p>
              </div>
              <CtaLink location="apparel_top" preset={{ productionType: "launch" }} className="btn-primary">생산 상담 신청</CtaLink>
            </div>
            <ul className="mt-10 grid grid-cols-2 gap-3 md:grid-cols-4">
              {SERVICES.map((t) => {
                const hl = t.includes("예산");
                return <li key={t} className={`flex gap-2.5 rounded-2xl border border-line p-5 text-[15px] font-bold md:text-[16px] ${hl ? "col-span-2 bg-burgundy text-white" : "bg-white"}`}><span className={`mt-[9px] h-1.5 w-1.5 shrink-0 ${hl ? "bg-white" : "bg-burgundy"}`} aria-hidden />{t}</li>;
              })}
            </ul>

            <div className="mt-16 flex flex-wrap items-end justify-between gap-2"><h3 className="text-[22px] font-bold">제작 가능 품목</h3><p className="text-[14px] text-sub">상의·하의·아우터·스포츠웨어 전 카테고리</p></div>
            <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
              {ITEMS.map(([k, t]) => (
                <li key={t} className="overflow-hidden rounded-2xl bg-[#f2f3f5] pb-4 text-center text-[15px] font-bold">
                  <div className="relative aspect-square"><Image src={`/img/items/${k}.webp`} alt={`${t} 생산 예시`} fill sizes="(max-width:640px) 50vw, (max-width:1024px) 25vw, 160px" className="object-contain" /></div>{t}
                </li>
              ))}
              <li className="flex flex-col items-center justify-center rounded-2xl bg-[#f2f3f5] px-2 pb-4 text-center text-[15px] font-bold">
                <div className="flex aspect-square w-full items-center justify-center"><span aria-hidden className="flex h-16 w-16 items-center justify-center rounded-full bg-[#dcdcde] text-4xl font-light text-white">+</span></div>기타 맞춤형 의류
              </li>
            </ul>

            <h3 className="mt-16 text-[22px] font-bold">고객 유형별 생산 솔루션</h3>
            <SegmentTabs />
          </div>
        </section>

        {/* 예산 맞춤 제작 */}
        <section id="budget" className="scroll-mt-28 bg-[#1a1718] text-white">
          <div className="relative overflow-hidden">
            <Image src="/img/budget-desk.webp" alt="원단 스와치와 디자인 도면, 계산기가 놓인 예산 설계 작업대" fill sizes="100vw" className="object-cover object-right opacity-70" />
            <div aria-hidden className="absolute inset-0 bg-gradient-to-b from-black/80 via-black/55 to-[#1a1718] md:bg-gradient-to-r md:from-black/90 md:via-black/60 md:to-black/10" />
            <div className="wrap relative py-16 md:py-24">
              <p className="font-en text-[12px] font-medium uppercase tracking-[0.18em] text-white/85">Budget-based Manufacturing</p>
              <h2 className="h2 mt-4">당신의 예산에 맞춰<br />생산을 설계합니다.</h2>
              <span aria-hidden className="mt-6 block h-[2px] w-20 bg-white/80" />
              <p className="mt-6 max-w-[620px] text-[16px] leading-[1.9] text-white/85">원단부터 수량, 공임, 디테일까지 — 고객의 총 예산에 맞는 최적의 생산 방식을 제안합니다. &ldquo;얼마면 되나요?&rdquo; 대신 &ldquo;이 예산으로 무엇을 만들 수 있을까요?&rdquo;에서 시작합니다.</p>
              <ul className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
                {FACTORS.map(([k, t, d], i) => (
                  <li key={t} className={`flex flex-col items-center rounded-xl border border-white/20 bg-white/10 px-3 py-6 text-center backdrop-blur-md ${i === 6 ? "col-span-2 sm:col-span-1" : ""}`}>
                    <FactorIcon k={k} />
                    <b className="mt-4 text-[15px] leading-snug">{t}</b>
                    <span className="mt-1.5 text-[12.5px] leading-snug text-white/70">{d}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <div className="wrap grid gap-10 pb-16 md:pb-24 lg:grid-cols-2">
            <div className="self-start rounded-2xl border border-white/30 p-6">
              <b className="block text-[18px]">생산대금 100% 선납 프로젝트 맞춤 지원</b>
              <p className="mt-3 text-[15px] leading-[1.8] text-white/80">생산대금을 100% 선납으로 진행하는 프로젝트는 계약 조건에 따라 샘플 개발 및 생산 준비 과정에서 맞춤형 지원이 가능합니다. 세부 조건은 상담 시 안내해 드립니다.</p>
            </div>
            <BudgetPlanner />
          </div>
        </section>

        {/* 제작 프로세스 */}
        <section id="process" className="scroll-mt-28 py-16 md:py-24">
          <div className="wrap">
            <p className="label">Process</p>
            <h2 className="h2 mt-4">상담부터 납품, 그 다음 생산까지</h2>
            <ol className="ml-1.5 mt-10 grid border-l-2 border-ink lg:ml-0 lg:grid-cols-7 lg:border-l-0 lg:border-t-2">
              {STEPS.map(([t, d], i) => (
                <li key={t} className="relative pb-6 pl-6 lg:pb-0 lg:pl-0 lg:pr-4 lg:pt-6">
                  <span className="absolute -left-[7px] top-1.5 h-3 w-3 rounded-full bg-burgundy lg:-top-[7px] lg:left-0" aria-hidden />
                  <span className="text-[13px] font-bold text-burgundy">STEP {i + 1}</span>
                  <b className="mt-1 block text-[17px]">{t}</b>
                  <span className="mt-1 block text-[14px] text-sub">{d}</span>
                </li>
              ))}
            </ol>
            <p className="mt-8 text-[14px] text-sub">샘플 제작은 일반적으로 약 2~3주가 걸리며, 본생산 일정은 품목·수량·생산 국가에 따라 상담 시 확정해 안내합니다.</p>
          </div>
        </section>

        {/* 포트폴리오 */}
        <section id="portfolio" className="scroll-mt-28 bg-ivory py-16 md:py-24">
          <div className="wrap">
            <p className="label">Portfolio</p>
            <h2 className="h2 mt-4">브랜더가 만든 제품</h2>
            <p className="lead mt-5 max-w-[720px]">브랜더의 기존 포트폴리오에서 다양한 의류 제작 사례를 확인해 보세요.</p>
            <div className="mt-10 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
              {[{"name":"퍼포먼스 쇼츠","en":"PERFORMANCE SHORTS","image":"/portfolio/performance-shorts.webp"},{"name":"벌룬 카고 쇼츠","en":"BALLOON CARGO SHORTS","image":"/portfolio/balloon-cargo-shorts.webp"},{"name":"와이드 트라우저","en":"WIDE TROUSERS","image":"/portfolio/wide-trousers.webp"},{"name":"카모 헨리넥","en":"CAMO HENLEY","image":"/portfolio/camo-henley.webp"},{"name":"롤드 헴 롱슬리브","en":"ROLLED HEM LONG SLEEVE","image":"/portfolio/rolled-hem-long-sleeve.webp"},{"name":"버건디 레더 재킷","en":"BURGUNDY LEATHER JACKET","image":"/portfolio/burgundy-leather-jacket.webp"},{"name":"후드 풀오버","en":"HOOD PULLOVER","image":"/portfolio/hood-pullover.webp"},{"name":"히든 셔츠","en":"HIDDEN SHIRT","image":"/portfolio/hidden-shirt.webp"},{"name":"워크 재킷","en":"WORK JACKET","image":"/portfolio/work-jacket.webp"},{"name":"리브 하프집업","en":"RIB HALF-ZIP","image":"/portfolio/rib-half-zip.webp"},{"name":"테크니컬 셸","en":"TECHNICAL SHELL","image":"/portfolio/technical-shell.webp"},{"name":"스터드 후디","en":"STUDDED HOODIE","image":"/portfolio/studded-hoodie.webp"}].map((work) => (
                <figure key={work.image} className="overflow-hidden rounded-2xl border border-line bg-white">
                  <div className="relative aspect-[4/5] bg-[#f5f4f2]"><Image src={work.image} alt={work.name} fill sizes="(max-width:768px) 50vw, (max-width:1024px) 33vw, 25vw" className="object-contain p-[8%]" /></div>
                  <figcaption className="border-t border-line px-3 py-4 md:px-5"><b className="block">{work.name}</b><span className="text-[11px] text-sub">{work.en}</span></figcaption>
                </figure>
              ))}
            </div>
            <div className="mt-4 grid gap-4 md:grid-cols-[1.4fr_1fr]">
              <figure className="overflow-hidden rounded-2xl border border-line bg-white">
                <div className="relative aspect-[4/3] bg-black"><Image src="/img/zip-hoodie-black.webp" alt="블랙 스트라이프 후드집업" fill sizes="(max-width:768px) 100vw, 58vw" className="object-contain p-[6%]" /></div>
                <figcaption className="border-t border-line px-5 py-4"><b className="block">스트라이프 후드집업</b><span className="text-[14px] text-sub">원단 · 패턴 · 샘플 · 본생산</span></figcaption>
              </figure>
              <figure className="overflow-hidden rounded-2xl border border-line bg-white">
                <div className="relative aspect-[4/3] bg-black"><Image src="/img/zip-hoodie-orange.webp" alt="오렌지 스트라이프 후드집업 뒷면 프린트" fill sizes="(max-width:768px) 100vw, 42vw" className="object-contain p-[6%]" /></div>
                <figcaption className="border-t border-line px-5 py-4"><b className="block">컬러 전개 · 백 프린트</b><span className="text-[14px] text-sub">같은 패턴으로 컬러와 프린트 변형</span></figcaption>
              </figure>
            </div>
          </div>
        </section>

        {/* BUSINESS 02 */}
        <section id="teamwear" className="scroll-mt-28 py-16 md:py-24">
          <div className="wrap">
            <p className="label">Business 02 · Custom Teamwear &amp; Uniforms</p>
            <h2 className="h2 mt-4">우리만의 단체복을<br />더 쉽고 합리적으로.</h2>
            <p className="lead mt-5 max-w-[720px]">기성 의류에 기업 로고, 단체명, 원하는 디자인을 나염·자수·DTF 전사로 적용해 단체복을 제작합니다.</p>
            <div className="mt-6 flex flex-wrap gap-2 text-[14px]">
              {["기업 유니폼", "대학교·학과 단체복", "동아리 단체복", "스포츠팀·러닝크루", "교회·행사 단체복", "매장·직원 유니폼", "나염", "자수", "DTF 전사"].map((t) => <span key={t} className="rounded-full border border-line bg-white px-3 py-1.5">{t}</span>)}
            </div>
            <p className="mt-6 rounded-xl border-l-[3px] border-burgundy bg-burgundy-soft px-5 py-4 text-[15px] leading-[1.8]">기성품 단체복은 <b>비판매용 단체 의류</b> 전용 서비스입니다. 판매할 의류를 새로 만들고 싶다면 <a href="#apparel" className="font-bold underline underline-offset-4">브랜드 의류 생산·납품</a>으로 상담해 주세요.</p>
            <div className="mt-10"><TeamwearCatalog /></div>
          </div>
        </section>

        {/* AI 디자인 */}
        <section id="ai" className="scroll-mt-28 bg-ink py-16 text-white md:py-20">
          <div className="wrap grid items-center gap-10 lg:grid-cols-[1.2fr_0.8fr]">
            <div>
              <p className="font-en text-[11px] font-medium uppercase tracking-[0.22em] text-[#d9798c]">AI Design Platform</p>
              <h2 className="h2 mt-4">기획은 더 빠르게,<br />개발은 더 정확하게.</h2>
              <p className="mt-5 text-[16px] leading-[1.9] text-[#b7adaa]">브랜더 AI 디자인 플랫폼은 고객의 의류 기획과 제품 개발을 돕는 기술 기반 서비스입니다. 아이디어를 시안으로 먼저 확인하고, 그 결과를 생산 상담으로 이어갈 수 있습니다.</p>
            </div>
            <div className="rounded-2xl border border-[#3a3234] p-7">
              <b className="text-[19px]">브랜더 AI 디자인 플랫폼</b>
              <p className="mt-2 text-[15px] text-[#b7adaa]">아이디어를 의류 디자인 시안으로 만들고, 완성한 시안으로 바로 생산 상담을 신청하세요.</p>
              <a href={siteConfig.brand.mainSite} target="_blank" rel="noopener" data-cta="ai_platform" className="btn-primary mt-6 w-full">AI 디자인 시작하기 →</a>
            </div>
          </div>
        </section>

        {/* 제작 가이드 */}
        <section className="scroll-mt-28 py-20 md:py-28" id="guide">
          <div className="wrap grid gap-10 lg:grid-cols-[0.7fr_1.3fr] lg:gap-16">
            <div>
              <p className="label">Guide</p>
              <h2 className="h2 mt-4">제작 가이드</h2>
              <p className="lead mt-6">처음 의류를 생산하는 분들이 가장 많이 묻는 내용입니다. 원하는 답이 없다면 상담 신청서나 카카오톡으로 남겨 주세요.</p>
            </div>
            <div className="border-t border-ink">
              {FAQ.map(([q, a]) => (
                <details key={q} className="group border-b border-line">
                  <summary className="flex cursor-pointer list-none items-start gap-4 py-5 text-[16px] font-bold leading-relaxed md:text-[17px] [&::-webkit-details-marker]:hidden">
                    <span className="font-en text-burgundy">Q</span><span className="flex-1">{q}</span>
                    <span className="relative mt-1.5 h-3 w-3 shrink-0" aria-hidden><span className="absolute left-0 top-1/2 h-px w-3 bg-ink" /><span className="absolute left-1/2 top-0 h-3 w-px bg-ink transition-transform group-open:scale-y-0" /></span>
                  </summary>
                  <p className="pb-6 pl-8 pr-6 text-[15px] leading-[1.9] text-sub">{a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
        {/* 상담 신청 */}
        <section className="scroll-mt-28 bg-ivory py-20 md:py-28" id="contact">
          <div className="wrap grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
            <div className="lg:sticky lg:top-32 lg:self-start">
              <p className="label">Contact</p>
              <h2 className="h2 mt-4">어떤 상담이<br />필요하신가요?</h2>
              <p className="lead mt-6">상담 유형을 고르면 필요한 항목만 보여 드립니다.<br />예산을 알려 주시면 예산에 맞춰 생산을 설계합니다.</p>
              <ul className="mt-8 grid gap-3 border-t border-line pt-6 text-[15px]">
                <li className="flex gap-3"><span className="font-en text-burgundy">—</span>필수 항목은 상담 유형·고객명·연락처뿐입니다.</li>
                <li className="flex gap-3"><span className="font-en text-burgundy">—</span>상담과 견적은 무료입니다.</li>
                <li className="flex gap-3"><span className="font-en text-burgundy">—</span>참고 이미지는 손그림 스케치도 괜찮아요.</li>
              </ul>
              {kakao || siteConfig.tel ? (
                <div className="mt-10 rounded-2xl border border-line bg-white p-6" id="kakao">
                  <p className="text-[16px] font-bold">카카오톡·전화로도 상담할 수 있어요</p>
                  <p className="mt-2 text-[14px] leading-relaxed text-sub">신청서 작성이 번거롭다면 카카오톡으로 디자인 이미지를 바로 보내 주세요.</p>
                  <div className="mt-5 flex flex-col gap-3 sm:flex-row">
                    <KakaoButton location="contact_box" className="btn-kakao flex-1">카카오톡 상담</KakaoButton>
                    <TelLink location="contact_box" className="btn-outline flex-1">전화 {siteConfig.tel}</TelLink>
                  </div>
                </div>
              ) : null}
            </div>
            <InquiryForm />
          </div>
        </section>

      </main>

      <footer className="bg-ink pb-28 pt-12 text-[13px] leading-[2] text-[#a59c9e] md:pb-12">
        <div className="wrap">
          <p className="flex items-center gap-2 text-[15px] font-bold text-white"><Image src="/img/logo-white.png" alt="" width={16} height={19} />브랜더 BRAND-ER</p>
          <p className="mt-3">{siteConfig.company.name} · 대표 {siteConfig.company.representative} · 사업자등록번호 {siteConfig.company.bizNo}<br />주소 {siteConfig.company.address}{siteConfig.tel && <> · 전화 {siteConfig.tel}</>}</p>
          <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1"><Link href="/privacy" className="font-bold text-white underline underline-offset-4">개인정보처리방침</Link><ConsentSettingsLink /><a href={siteConfig.brand.mainSite} className="underline underline-offset-4" target="_blank" rel="noopener">브랜더 공식 홈페이지</a></p>
          <p className="mt-4 font-en text-[11px]">© BRAND-ER. All rights reserved.</p>
        </div>
      </footer>
      <StickyBar />
    </>
  );
}
