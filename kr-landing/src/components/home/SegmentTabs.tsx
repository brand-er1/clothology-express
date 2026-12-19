"use client";
import { useState } from "react";
import { CtaLink } from "../Cta";

const SEG = [
  { k: "launch", t: "예비 창업자", h: "첫 브랜드, 첫 제품부터 함께", w: "디자인 경험이나 생산 지식이 없어도 시작할 수 있습니다. 국내 20장부터 소량 생산으로 시장 반응을 확인하세요.",
    s: [["아이디어 정리", "손그림·참고 이미지로 제품 기획을 구체화"], ["예산 맞춤 사양", "창업 예산 안에서 원단·디테일 설계"], ["패턴·샘플", "첫 샘플로 핏과 품질 확인"], ["국내 소량 생산", "20장부터 첫 생산"], ["라벨·패키징", "브랜드 라벨과 포장까지 완성"]] },
  { k: "reorder", t: "소규모 브랜드", h: "운영 중인 브랜드의 생산 부담을 덜어드립니다", w: "시즌 신상품 개발과 기존 상품 리오더를 안정적으로. 같은 제품을 같은 품질로 다시 만듭니다.",
    s: [["시즌 신상품 개발", "시즌 라인업 기획과 원단 제안"], ["기존 상품 리오더", "작업지시서 기반 동일 품질 재생산"], ["원단·부자재 소싱", "국내·중국·일본 거래처 활용"], ["품질 검수", "출고 전 검수 후 납품"], ["수량별 단가 조율", "판매 추이에 맞춘 생산 수량 설계"]] },
  { k: "enterprise", t: "중대형 패션 기업", h: "생산 부서처럼 움직이는 제조 파트너", w: "대량 생산, 다품목 동시 진행, 정기 납품 일정까지. 3개국 생산·소싱 네트워크로 대응합니다.",
    s: [["ODM 제안", "상품 기획과 샘플 제안"], ["대량 생산", "국내외 생산 방식 선택과 공정 관리"], ["지속 공급 계약", "시즌·연간 단위 정기 생산 공급"], ["품질 관리", "기준서 기반 검수와 불량 대응"], ["납기 관리", "물류 일정에 맞춘 분할 납품"]] }
] as const;

export function SegmentTabs() {
  const [i, setI] = useState(0);
  const s = SEG[i];
  return (
    <div className="mt-6">
      <div role="tablist" aria-label="고객 유형" className="grid grid-cols-3 border-b border-ink"
        onKeyDown={(e) => { if (e.key === "ArrowRight") setI((i + 1) % 3); if (e.key === "ArrowLeft") setI((i + 2) % 3); }}>
        {SEG.map((x, j) => (
          <button key={x.k} role="tab" type="button" id={`seg-${x.k}`} aria-selected={i === j} aria-controls="seg-panel" tabIndex={i === j ? 0 : -1} onClick={() => setI(j)}
            className={`min-h-[56px] border border-b-0 px-2 text-[14px] font-bold md:text-[16px] ${i === j ? "border-ink bg-ink text-white" : "border-line bg-white text-ink hover:border-ink"}`}>{x.t}</button>
        ))}
      </div>
      <div role="tabpanel" id="seg-panel" aria-labelledby={`seg-${s.k}`} className="grid gap-8 border border-t-0 border-ink bg-white p-6 md:grid-cols-[0.9fr_1.1fr] md:p-10">
        <div>
          <p className="text-[13px] font-bold text-burgundy">{s.t}</p>
          <h4 className="mt-2 text-[22px] font-bold leading-snug md:text-[26px]">{s.h}</h4>
          <p className="mt-3 text-[15px] leading-[1.8] text-sub">{s.w}</p>
          <CtaLink location={`segment_${s.k}`} preset={{ productionType: s.k }} className="btn-primary mt-6">{s.t} 상담 신청</CtaLink>
        </div>
        <ol className="grid gap-3">
          {s.s.map(([b, t], n) => (
            <li key={b} className="grid grid-cols-[36px_1fr] gap-3 border-b border-line pb-3">
              <span className="font-en font-bold text-burgundy">{String(n + 1).padStart(2, "0")}</span>
              <div><b className="block">{b}</b><span className="text-[14px] text-sub">{t}</span></div>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
