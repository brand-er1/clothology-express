"use client";
import { useState } from "react";
import { presetForm, goToForm } from "../Cta";
import { track } from "@/lib/tracking";

const num = (v: string) => Number(v.replace(/[^\d]/g, "")) || 0;
const fmt = (n: number) => (n ? n.toLocaleString("ko-KR") : "");

/** 총 예산 ÷ 수량으로 장당 예산을 보여 주고, 그 값으로 상담 신청서를 채운다 */
export function BudgetPlanner() {
  const [total, setTotal] = useState("3,000,000");
  const [qty, setQty] = useState("100");
  const t = num(total), q = num(qty), per = q ? Math.floor(t / q) : 0;
  const tip = !q ? "수량을 입력해 주세요." : q < 20
    ? "20장 미만은 기성품 단체복이나 샘플 개발 상담을 권해 드립니다."
    : "이 금액 안에서 원단·공임·부자재·후가공·생산 방식을 조율해 사양을 설계합니다. 실제 견적은 품목과 사양에 따라 달라집니다.";
  return (
    <div className="rounded-2xl bg-white p-6 text-ink md:p-8">
      <p className="text-[18px] font-bold">예산 설계 미리보기</p>
      <label htmlFor="bp-total" className="mt-5 block text-[15px] font-bold">총 제작 예산 (원)</label>
      <input id="bp-total" inputMode="numeric" className="field mt-2" value={total} onChange={(e) => setTotal(fmt(num(e.target.value)))} />
      <label htmlFor="bp-qty" className="mt-4 block text-[15px] font-bold">희망 수량 (장)</label>
      <input id="bp-qty" inputMode="numeric" className="field mt-2" value={qty} onChange={(e) => setQty(fmt(num(e.target.value)))} />
      <div className="mt-6 rounded-xl bg-burgundy-soft p-5" aria-live="polite">
        <span className="text-[14px]">장당 사용 가능한 예산</span>
        <b className="block text-[34px] font-black leading-tight text-burgundy">{q ? `${per.toLocaleString("ko-KR")}원` : "—"}</b>
        <p className="mt-2 text-[14px] leading-relaxed text-sub">{tip}</p>
      </div>
      <button type="button" className="btn-primary mt-5 w-full" onClick={() => {
        track("CtaClick", { location: "budget_planner" });
        presetForm({ productionType: "launch", message: `총 예산 ${total}원, 희망 수량 ${qty}장(장당 약 ${per.toLocaleString("ko-KR")}원)으로 예산 맞춤 생산을 상담하고 싶습니다.` });
        goToForm();
      }}>이 예산으로 상담 신청</button>
    </div>
  );
}
