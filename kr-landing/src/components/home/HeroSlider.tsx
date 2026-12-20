"use client";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { CtaLink } from "../Cta";

const SLIDES = [
  { no: "01", tag: "브랜드 의류 생산 및 납품", h: ["브랜드는 당신이,", "생산은 브랜더가."], d: "예비 창업자부터 중대형 패션 기업까지. 판매용 의류의 기획·개발·생산·납품을 한 곳에서 책임집니다.", cta: "생산 상담 신청", type: "launch", bg: "bg-burgundy text-white", art: ["jacket", "#f6f2ea"], href: "#apparel", sub: "생산·납품 서비스 보기", img: "/img/hero-studio.webp", alt: "원단과 패턴, 샘플 의류가 놓인 브랜더 작업 테이블" },
  { no: "02", tag: "예산 맞춤형 생산", h: ["정해진 예산 안에서,", "가장 좋은 제품을 만듭니다."], d: "총 예산과 희망 수량을 알려주세요. 원단·공임·부자재·생산 방식을 조율해 예산에 맞는 사양을 설계합니다.", cta: "예산 맞춤 상담", type: "launch", bg: "bg-ink text-white", art: ["hood", "#6e1628"], href: "#budget", sub: "예산 맞춤 제작 알아보기", img: "/img/hero-sample.webp", alt: "재킷 봉제 디테일을 확인하는 샘플 작업" },
  { no: "03", tag: "패션 기업 생산 파트너", h: ["제품 개발부터", "지속적인 생산 공급까지."], d: "시즌 신상품 개발, 리오더, 장기 생산 공급 계약까지. 브랜드의 생산 부서처럼 움직입니다.", cta: "기업 생산 문의", type: "enterprise", bg: "bg-[#2a2224] text-white", art: ["coat", "#c9bfb2"], href: "#process", sub: "제작 프로세스 보기", img: "/img/hero-range.webp", alt: "후드티·셔츠·패딩 등 다양한 생산 품목이 진열된 쇼룸" },
  { no: "04", tag: "기성품 단체복", h: ["우리 팀의 이름을,", "우리만의 옷에."], d: "기성 의류에 로고를 더해 완성하는 단체복.", cta: "단체복 견적 문의", type: "teamwear", bg: "bg-ink text-white", art: ["tee", "#141112"], href: "#teamwear", sub: "단체복 카탈로그", img: "/img/hero-teamwear-brand-er.webp", alt: "브랜더 로고를 적용한 티셔츠, 폴로셔츠, 맨투맨과 후드집업 연출 이미지" }
] as const;

export function HeroSlider() {
  const ref = useRef<HTMLDivElement>(null);
  const [cur, setCur] = useState(0);
  const [paused, setPaused] = useState(false);
  const go = (i: number) => { const el = ref.current; if (!el) return; const n = (i + SLIDES.length) % SLIDES.length; el.scrollTo({ left: el.clientWidth * n, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); };
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const on = () => setCur(Math.round(el.scrollLeft / Math.max(1, el.clientWidth)));
    el.addEventListener("scroll", on, { passive: true });
    return () => el.removeEventListener("scroll", on);
  }, []);
  useEffect(() => {
    const el = ref.current;
    if (!el || paused) return;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let timer: number | undefined;
    let touching = false;
    const schedule = () => {
      window.clearTimeout(timer);
      if (touching || document.hidden || motion.matches) return;
      timer = window.setTimeout(() => {
        const index = Math.round(el.scrollLeft / Math.max(1, el.clientWidth));
        go(index + 1);
        schedule();
      }, 2000);
    };
    const hold = () => { touching = true; schedule(); };
    const release = () => { touching = false; schedule(); };
    el.addEventListener("touchstart", hold, { passive: true });
    el.addEventListener("touchend", release);
    el.addEventListener("touchcancel", release);
    el.addEventListener("scroll", schedule, { passive: true });
    document.addEventListener("visibilitychange", release);
    motion.addEventListener("change", schedule);
    schedule();
    return () => {
      window.clearTimeout(timer);
      el.removeEventListener("touchstart", hold);
      el.removeEventListener("touchend", release);
      el.removeEventListener("touchcancel", release);
      el.removeEventListener("scroll", schedule);
      document.removeEventListener("visibilitychange", release);
      motion.removeEventListener("change", schedule);
    };
  }, [paused]);

  return (
    <section className="relative" aria-roledescription="carousel" aria-label="브랜더 주요 서비스">
      <div ref={ref} tabIndex={0}
        onKeyDown={(e) => { if (e.key === "ArrowRight") go(cur + 1); if (e.key === "ArrowLeft") go(cur - 1); }}
        className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {SLIDES.map((s, i) => (
          <div key={s.no} className={`relative grid w-full min-w-0 shrink-0 snap-start overflow-hidden min-h-[560px] md:min-h-[640px] ${s.bg}`} aria-roledescription="slide" aria-label={`${i + 1} / ${SLIDES.length}`}>
            {s.img && (<>
              <Image src={s.img} alt={s.alt} fill priority={i === 0} sizes="100vw" className="object-cover object-[70%_center]" />
              <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/60 to-black/10 md:bg-gradient-to-r md:from-black/85 md:via-black/50 md:to-black/0" />
            </>)}
            <div className={`relative flex min-w-0 flex-col px-5 justify-end pb-24 pt-40 md:max-w-[820px] md:justify-center md:min-h-[600px] md:py-20 md:pl-[max(32px,calc((100vw-1200px)/2+32px))] md:pr-10`}>
              <p className="text-[13px] font-bold opacity-80">{s.no} · {s.tag}</p>
              {i === 0
                ? <h1 className="mt-4 text-[34px] font-black leading-[1.2] tracking-ko sm:text-[44px] lg:text-[56px]">{s.h[0]}<br />{s.h[1]}</h1>
                : <p className="mt-4 text-[34px] font-black leading-[1.2] tracking-ko sm:text-[44px] lg:text-[56px]">{s.h[0]}<br />{s.h[1]}</p>}
              <p className="mt-5 max-w-[520px] text-[16px] leading-[1.8] opacity-85">{s.d}</p>
              <div className="mt-8 flex flex-wrap gap-3">
                <CtaLink location={`hero_${s.no}`} preset={{ productionType: s.type }} className={`btn ${i === 3 ? "bg-burgundy text-white hover:bg-burgundy-dark" : "bg-white text-ink hover:bg-ivory"}`}>{s.cta}</CtaLink>
                <a href={s.href} className={`btn border border-white/60`}>{s.sub}</a>
              </div>
            </div>
          </div>
        ))}
      </div>
      <div className="absolute bottom-6 left-5 flex items-center gap-2 md:left-[max(32px,calc((100vw-1200px)/2+32px))]">
        <button type="button" aria-label="이전 슬라이드" onClick={() => go(cur - 1)} className="h-11 w-11 border border-white/50 bg-black/25 text-lg text-white">‹</button>
        <button type="button" aria-label="다음 슬라이드" onClick={() => go(cur + 1)} className="h-11 w-11 border border-white/50 bg-black/25 text-lg text-white">›</button>
        <button type="button" aria-label={paused ? "자동 재생 시작" : "자동 재생 일시정지"} onClick={() => setPaused(value => !value)} className="h-11 w-11 border border-white/50 bg-black/25 text-sm text-white motion-reduce:hidden">{paused ? "▶" : "Ⅱ"}</button>
        <div className="flex">
          {SLIDES.map((s, i) => (
            <button key={s.no} type="button" aria-label={`${i + 1}번 슬라이드`} aria-current={cur === i} onClick={() => go(i)} className="relative h-11 w-8">
              <span className={`absolute inset-x-1 top-1/2 h-[3px] ${cur === i ? "bg-white" : "bg-white/40"}`} />
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
