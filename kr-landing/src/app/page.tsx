import Image from "next/image";
import Link from "next/link";
import { CtaLink, KakaoButton, TelLink } from "@/components/Cta";
import { InquiryForm } from "@/components/InquiryForm";
import { StickyBar } from "@/components/StickyBar";
import { ConsentSettingsLink } from "@/components/ConsentBanner";
import { siteConfig, kakaoEnabled } from "@/lib/config";

// 기존 한국 랜딩에서 쓰던 답변을 그대로 사용 (확정되지 않은 비용·기간은 상담 후 안내)
const FAQ: [string, string][] = [
  ["최소 몇 장부터 제작할 수 있나요?", "국내 생산은 20장, 중국 생산은 100장, 일본 생산은 200장부터 제작할 수 있습니다. 품목, 원단, 생산업체에 따라 최소 수량은 달라질 수 있습니다."],
  ["디자인 시안이 없어도 제작할 수 있나요?", "네. 참고 이미지나 아이디어만 있어도 상담을 시작할 수 있고, 브랜더의 AI 의류 디자인 생성으로 구체적인 시안을 만든 뒤 제작을 진행할 수 있습니다."],
  ["원단을 직접 선택할 수 있나요?", "네. 국내·중국·일본의 원단과 부자재를 제안해 드리며, 촉감·두께·가격을 비교해 직접 선택하실 수 있습니다."],
  ["샘플 제작 비용은 얼마인가요?", "샘플 비용은 품목, 원단, 디테일 난이도에 따라 달라집니다. 상담 시 디자인을 확인한 뒤 샘플 비용과 일정을 먼저 안내해 드리고, 동의하신 후에 진행합니다."],
  ["자체 브랜드 라벨도 제작할 수 있나요?", "네. 메인라벨, 케어라벨, 행택, 개별 포장까지 브랜드에 맞춰 함께 제작합니다."],
  ["단체복이나 유니폼도 제작할 수 있나요?", "네. 단체 티셔츠, 후드·맨투맨, 회사 유니폼처럼 기성 의류에 로고나 디자인을 프린트·자수하는 제작도 상담해 드립니다. 수량과 가공 방식을 알려 주시면 가능한 방법을 안내해 드립니다."],
  ["국내 생산과 중국 생산의 차이는 무엇인가요?", "국내 생산은 20장부터 소량 생산이 가능하고 소통과 수정이 빠릅니다. 중국 생산은 100장부터 가능하며 수량이 많을수록 합리적인 단가로 대량 생산하기 좋습니다."],
  ["제작 기간은 얼마나 걸리나요?", "샘플 제작은 일반적으로 약 2~3주가 걸립니다. 본생산 기간은 품목, 수량, 생산 국가, 원단 발주 일정에 따라 달라지며 상담 시 확정 일정을 안내합니다."],
  ["기존에 판매하던 제품도 자체제작할 수 있나요?", "네. 판매 중인 제품의 사진이나 실물을 바탕으로 원단, 핏, 디테일을 브랜드에 맞게 바꿔 자체 상품으로 개발할 수 있습니다. 타 브랜드의 디자인을 그대로 복제하는 제작은 진행하지 않습니다."],
  ["예산에 맞춰 제작할 수 있나요?", "네. 예산을 알려주시면 생산 국가, 원단, 수량, 부자재 조합을 조정해 예산 안에서 가능한 제작 방식을 제안해 드립니다."]
];

const SERVICES = [
  { no: "01", t: "오리지널 의류 제작·OEM", d: "원단 선정부터 패턴, 샘플, 본생산까지. 머릿속 디자인을 브랜드 제품으로 처음부터 만들어 드립니다.", list: ["원단 소싱", "패턴 제작", "샘플 제작", "브랜드 라벨·패키징", "자수·프린트 가공", "국내 소량 생산", "검수·납품"], cta: "오리지널 의류 제작 상담", type: "original" },
  { no: "02", t: "단체복·프린트 제작", d: "기성 의류에 로고나 디자인을 프린트·자수해 팀과 행사에 맞는 옷을 만듭니다.", list: ["단체 티셔츠", "후드·맨투맨", "팀복·동아리복", "학과·과 단체복", "회사 유니폼", "행사 굿즈"], cta: "단체복 제작 상담", type: "teamwear" }
];

export default function Page() {
  const kakao = kakaoEnabled();
  const jsonLd = [
    { "@context": "https://schema.org", "@type": "Organization", name: "브랜더 BRAND-ER", alternateName: ["브랜더", "BRAND-ER"], url: siteConfig.siteUrl, logo: `${siteConfig.siteUrl}/img/logo.png`, sameAs: [siteConfig.brand.mainSite], ...(siteConfig.tel ? { telephone: siteConfig.tel } : {}) },
    { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: FAQ.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) }
  ];
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-line bg-paper/95 backdrop-blur">
        <div className="wrap flex h-[60px] items-center gap-6 md:h-[68px]">
          <Link href="/" className="flex items-center gap-2.5" aria-label="브랜더 BRAND-ER 첫 화면">
            <Image src="/img/logo.png" alt="" width={22} height={26} priority />
            <span className="font-en text-[17px] font-bold tracking-[0.04em]">BRAND-ER</span>
            <span className="hidden text-[12px] text-sub sm:inline">브랜더</span>
          </Link>
          <nav aria-label="페이지 메뉴" className="ml-auto hidden gap-7 text-[14px] text-sub lg:flex">
            <a href="#services" className="hover:text-ink">서비스</a><a href="#contact" className="hover:text-ink">무료 상담</a><a href="#faq" className="hover:text-ink">자주 묻는 질문</a>
          </nav>
          <CtaLink location="header" className="btn-primary ml-auto min-h-[40px] px-4 text-[14px] lg:ml-0">무료 상담</CtaLink>
        </div>
      </header>

      <main>
        {/* HERO */}
        <section className="border-b border-line">
          <div className="grid md:grid-cols-[1.05fr_0.95fr]">
            <div className="flex flex-col justify-center px-5 pb-10 pt-10 md:py-20 md:pl-[max(32px,calc((100vw-1200px)/2+32px))] md:pr-12">
              <p className="label">Apparel OEM · ODM</p>
              <h1 className="mt-5 text-[32px] font-bold leading-[1.35] tracking-ko sm:text-[40px] md:text-[46px] lg:text-[54px]">
                당신의 디자인,<br /><span className="text-burgundy">브랜더</span>가<br className="sm:hidden" /> 제품으로 만듭니다.
              </h1>
              <p className="lead mt-6 max-w-[520px]">
                원단 선정부터 패턴, 샘플, 본생산까지.{" "}<br className="hidden md:block" />
                복잡한 의류 제작 과정은 브랜더에게 맡기고, 브랜드에 집중하세요.
              </p>
              <ul className="mt-8 grid grid-cols-2 border-l border-t border-line text-[14px] font-bold md:text-[15px]">
                {["국내 최소 20장부터 제작", "국내·중국·일본 생산 네트워크", "원단부터 라벨까지 맞춤 제작", "예산에 맞춘 제작 방식 제안", "단체복·유니폼도 제작 가능"].map((t, i) => (
                  <li key={t} className={`flex items-center gap-2 border-b border-r border-line px-3 py-3.5 leading-snug ${i === 4 ? "col-span-2" : ""}`}><span className="h-1.5 w-1.5 shrink-0 bg-burgundy" aria-hidden />{t}</li>
                ))}
              </ul>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <CtaLink location="hero" className="btn-primary sm:min-w-[220px]">무료 제작 상담받기</CtaLink>
                <KakaoButton location="hero" className="btn-kakao sm:min-w-[200px]">카카오톡 상담</KakaoButton>
              </div>
              <p className="mt-4 text-[13px] text-sub">※ 국내 생산 20장 · 중국 100장 · 일본 200장부터. 품목과 원단에 따라 달라질 수 있습니다.</p>
            </div>
            <div className="relative min-h-[380px] bg-black md:min-h-0">
              <Image src="/img/zip-hoodie-black.webp" alt="블랙 스트라이프 후드집업" fill priority sizes="(max-width:768px) 100vw, 48vw" className="object-contain object-[40%_50%] p-[6%] pr-[22%]" />
              <div className="absolute bottom-[6%] right-[5%] w-[34%] max-w-[230px] border border-[#2b2627] bg-black">
                <div className="relative aspect-square"><Image src="/img/zip-hoodie-orange.webp" alt="오렌지 스트라이프 후드집업 뒷면 프린트" fill sizes="230px" className="object-cover" /></div>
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
            <h2 className="h2 mt-4">두 가지 제작 서비스</h2>
            <div className="mt-10 grid gap-px border border-ink bg-ink md:grid-cols-2">
              {SERVICES.map((sv) => (
                <article key={sv.no} className="flex flex-col bg-white p-6 md:p-10">
                  <p className="font-en text-[11px] tracking-[0.2em] text-burgundy">SERVICE {sv.no}</p>
                  <h3 className="mt-3 text-[21px] font-bold leading-snug md:text-[24px]">{sv.t}</h3>
                  <p className="mt-3 text-[15px] leading-[1.8] text-sub">{sv.d}</p>
                  <p className="mt-4 text-[14px] leading-[1.8]">{sv.list.join(" · ")}</p>
                  <CtaLink location={`service_${sv.no}`} preset={{ productionType: sv.type }} className="btn-outline mt-7 self-start">{sv.cta} →</CtaLink>
                </article>
              ))}
            </div>
            <p className="mt-6 text-[14px] leading-relaxed text-sub">상의·하의·아우터·유니폼 등 의류 전 카테고리를 제작합니다. 국내 생산은 20장부터 가능합니다(품목에 따라 다름).</p>
          </div>
        </section>

        {/* CONTACT */}
        <section className="bg-ivory py-20 md:py-28" id="contact">
          <div className="wrap grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
            <div className="lg:sticky lg:top-24 lg:self-start">
              <p className="label">Contact</p>
              <h2 className="h2 mt-4">무료 제작 상담을<br />신청하세요.</h2>
              <p className="lead mt-6">디자인이 정해지지 않아도 괜찮습니다.<br />원하는 수량과 예산에 맞춰 제작 방식을 안내해 드립니다.</p>
              <ul className="mt-8 grid gap-3 border-t border-line pt-6 text-[15px]">
                <li className="flex gap-3"><span className="font-en text-burgundy">—</span>필수 항목은 3개뿐, 1분이면 신청할 수 있어요.</li>
                <li className="flex gap-3"><span className="font-en text-burgundy">—</span>상담과 견적은 무료입니다.</li>
                <li className="flex gap-3"><span className="font-en text-burgundy">—</span>참고 이미지는 손그림 스케치도 괜찮아요.</li>
              </ul>
              {kakao || siteConfig.tel ? (
                <div className="mt-10 border border-ink bg-white p-6" id="kakao">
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

        {/* FAQ */}
        <section className="py-20 md:py-28" id="faq">
          <div className="wrap grid gap-10 lg:grid-cols-[0.7fr_1.3fr] lg:gap-16">
            <div>
              <p className="label">FAQ</p>
              <h2 className="h2 mt-4">자주 묻는 질문</h2>
              <p className="lead mt-6">원하는 답이 없다면 상담 신청서나 카카오톡으로 남겨 주세요. 담당자가 직접 답변드립니다.</p>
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
