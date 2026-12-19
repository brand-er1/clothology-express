"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { BUDGETS, DELIVERIES, ITEMS, MAX_IMAGES, PRODUCTION_TYPES, QUANTITIES, normalizePhone } from "@/lib/inquiry";
import { COMPANY_FIELD, TYPE_QUESTIONS, cartText, type CartLine } from "@/lib/form-questions";
import { getCookie, readAttribution } from "@/lib/attribution";
import { trackingAllowed, track, trackLeadOnce } from "@/lib/tracking";
import type { Preset } from "./Cta";

type Img = { name: string; blob: Blob; preview: string };
type Errors = Partial<Record<"name" | "phone" | "productionType" | "company" | "email" | "privacyConsent" | "form", string>>;

const newKey = () => (crypto.randomUUID ? crypto.randomUUID().replace(/-/g, "") : Date.now().toString(36) + Math.random().toString(36).slice(2, 14) + "abcdef0123");

async function compress(file: File): Promise<Img> {
  if (file.size > 15 * 1024 * 1024) throw new Error("too large");
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    const k = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
    const ctx = c.getContext("2d")!; ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c.width, c.height); ctx.drawImage(img, 0, 0, c.width, c.height);
    const blob = await new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("encode"))), "image/jpeg", 0.82));
    return { name: file.name.replace(/\.[^.]+$/, "").slice(0, 60) + ".jpg", blob, preview: URL.createObjectURL(blob) };
  } finally { URL.revokeObjectURL(url); }
}

function Req() { return <span className="ml-2 rounded-full bg-burgundy px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-white">필수</span>; }
function Opt() { return <span className="ml-2 rounded-full border border-[#cfc7bc] px-1.5 py-0.5 text-[10px] tracking-wider text-sub">선택</span>; }

export function InquiryForm() {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const t0 = useRef(Date.now());
  const started = useRef(false);
  const keyRef = useRef(newKey());
  const lastSig = useRef("");
  const [productionType, setProductionType] = useState("");
  const [items, setItems] = useState<string[]>([]);
  const [answers, setAnswers] = useState<Record<string, string[]>>({});
  const [cart, setCart] = useState<CartLine[]>([]);
  const msgRef = useRef<HTMLTextAreaElement>(null);
  const [images, setImages] = useState<Img[]>([]);
  const [fileNote, setFileNote] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ kind: "error" | "info"; text: string } | null>(null);
  // 서버 렌더링과 맞추기 위해 URL의 ?test=1 은 마운트 후에 읽는다(하이드레이션 불일치 방지)
  const [test, setTest] = useState(false);
  useEffect(() => { setTest(new URLSearchParams(location.search).get("test") === "1"); }, []);

  useEffect(() => {
    const onPreset = (e: Event) => {
      const p = (e as CustomEvent<Preset>).detail;
      if (p.item) setItems((cur) => (cur.includes(p.item!) ? cur : [...cur, p.item!]));
      if (p.productionType) { setProductionType(p.productionType); setErrors((x) => ({ ...x, productionType: undefined })); }
      if (p.cart) { setCart(p.cart); setItems((cur) => [...new Set([...cur, ...p.cart!.map((l) => l.item)])]); }
      if (p.message && msgRef.current && !msgRef.current.value.trim()) msgRef.current.value = p.message;
    };
    window.addEventListener("kr-preset", onPreset);
    return () => window.removeEventListener("kr-preset", onPreset);
  }, []);

  const start = () => { if (!started.current) { started.current = true; track("FormStart", { form: "inquiry" }); } };

  const onFiles = async (list: FileList | null) => {
    const files = Array.from(list ?? []);
    const room = MAX_IMAGES - images.length, bad: string[] = [], added: Img[] = [];
    for (const f of files.slice(0, Math.max(0, room))) {
      if (!/^image\/(jpeg|png|webp|heic|heif)$/.test(f.type) && !/\.(jpe?g|png|webp|heic)$/i.test(f.name)) { bad.push(f.name); continue; }
      try { added.push(await compress(f)); } catch { bad.push(f.name); }
    }
    setImages((cur) => [...cur, ...added]);
    setFileNote([files.length > room ? `이미지는 ${MAX_IMAGES}장까지 첨부할 수 있습니다.` : "", bad.length ? `첨부하지 못한 파일: ${bad.join(", ")} (JPG·PNG·WEBP, 15MB 이하)` : ""].filter(Boolean).join(" "));
  };

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (busy) return;
    const f = new FormData(e.currentTarget);
    const v = (k: string) => String(f.get(k) ?? "").trim();
    const next: Errors = {};
    if (!v("name")) next.name = "고객명 또는 브랜드명을 입력해 주세요.";
    if (!normalizePhone(v("phone"))) next.phone = "연락 가능한 전화번호를 정확히 입력해 주세요.";
    if (!productionType) next.productionType = "상담 유형을 선택해 주세요.";
    if (COMPANY_FIELD[productionType]?.required && !v("company")) next.company = `${COMPANY_FIELD[productionType].label}을 입력해 주세요.`;
    if (v("email") && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v("email"))) next.email = "이메일 형식을 확인해 주세요.";
    if (f.get("privacy") !== "on") next.privacyConsent = "개인정보 수집·이용에 동의해 주세요.";
    setErrors(next); setNotice(null);
    if (Object.keys(next).length) {
      const first = formRef.current?.querySelector(`[data-err="${Object.keys(next)[0]}"]`) as HTMLElement | null;
      first?.scrollIntoView({ block: "center" }); (first?.querySelector("input") as HTMLInputElement | null)?.focus({ preventScroll: true });
      return;
    }
    const consent = trackingAllowed();
    const qs = TYPE_QUESTIONS[productionType] ?? [];
    const details: [string, string][] = qs.map((q) => [q.label, (answers[q.key] ?? []).join(", ").trim()] as [string, string]).filter(([, a]) => a);
    if (productionType === "teamwear" && cart.length) details.unshift(["선택 품목", cartText(cart).slice(0, 600)]);
    const payload = {
      name: v("name"), company: v("company"), productionType, items, quantity: v("quantity") || undefined, budget: v("budget") || undefined,
      kakaoId: v("kakaoId"), phone: v("phone"), email: v("email"), instagram: v("instagram"), desiredDelivery: v("desiredDelivery") || undefined,
      message: v("message"), details, privacyConsent: true, trackingConsent: consent
    };
    // 내용이 바뀌면 새 전송 키, 같은 내용을 다시 보내면 같은 키(서버에서 중복 저장 방지)
    const sig = JSON.stringify([payload, images.length]);
    if (lastSig.current && sig !== lastSig.current) keyRef.current = newKey();
    lastSig.current = sig;
    const a = readAttribution();
    const body = new FormData();
    body.set("payload", JSON.stringify({
      ...payload, submissionKey: keyRef.current,
      attribution: { utm_source: a.utm_source, utm_medium: a.utm_medium, utm_campaign: a.utm_campaign, utm_content: a.utm_content, utm_term: a.utm_term, fbclid: a.fbclid, landing_url: a.landing_url, referrer: a.referrer },
      fbp: consent ? getCookie("_fbp") : undefined, fbc: consent ? getCookie("_fbc") || (a.fbclid ? `fb.1.${a.at ?? Date.now()}.${a.fbclid}` : undefined) : undefined,
      website: v("website"), elapsedMs: Date.now() - t0.current, test
    }));
    images.forEach((im) => body.append("images", im.blob, im.name));

    setBusy(true);
    const ctl = new AbortController(); const timer = setTimeout(() => ctl.abort(), 45000);
    try {
      const res = await fetch("/api/inquiries", { method: "POST", body, signal: ctl.signal });
      const out = await res.json().catch(() => ({ ok: false, error: "" }));
      if (!res.ok || !out.ok) {
        if (out.fields) setErrors(out.fields);
        throw Object.assign(new Error("failed"), { user: out.error as string | undefined });
      }
      const key = keyRef.current;
      if (!out.duplicate && !test) trackLeadOnce(key, { content_name: PRODUCTION_TYPES.find((p) => p.value === productionType)?.label, production_type: productionType, items: items.join(","), quantity: payload.quantity ?? "", budget: payload.budget ?? "" });
      sessionStorage.setItem("kr_inquiry_done", JSON.stringify({ id: out.id, duplicate: Boolean(out.duplicate), at: Date.now() }));
      keyRef.current = newKey(); lastSig.current = "";
      router.push("/thanks");
    } catch (err) {
      const user = (err as { user?: string }).user;
      const aborted = (err as Error).name === "AbortError";
      setNotice({ kind: "error", text: `${aborted ? "통신이 지연되고 있습니다. " : user ? user + " " : "전송에 실패했습니다. "}입력한 내용은 그대로 남아 있으니 「상담 신청하기」를 다시 눌러 주세요. 계속 안 되면 카카오톡이나 전화로 연락해 주세요.` });
    } finally { clearTimeout(timer); setBusy(false); }
  };

  const err = (k: keyof Errors) => errors[k] ? <p className="mt-2 text-[13px] text-[#b3261e]" role="alert">{errors[k]}</p> : null;
  const legend = "mb-3 block text-[15px] font-bold";
  const company = COMPANY_FIELD[productionType] ?? { label: "브랜드·회사명" };
  const typeLabel = PRODUCTION_TYPES.find((p) => p.value === productionType)?.label ?? "";

  return (
    <form ref={formRef} onSubmit={onSubmit} onFocus={start} onChange={start} noValidate aria-label="상담 신청서" className="rounded-2xl border border-line bg-white p-5 md:rounded-3xl md:p-10">
      {test && <p className="mb-6 bg-[#1f5f99] px-3 py-2 text-[13px] text-white">테스트 모드: 테스트 데이터로 저장되고, 광고 전환 이벤트는 보내지 않습니다.</p>}
      <div className="absolute -left-[9999px] h-px w-px overflow-hidden" aria-hidden><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>

      <fieldset data-err="productionType">
        <legend className={legend}>상담 유형<Req /></legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {PRODUCTION_TYPES.map((p) => (
            <label key={p.value} className="chip"><input type="radio" name="productionType" value={p.value} checked={productionType === p.value}
              onChange={() => { setProductionType(p.value); setErrors((x) => ({ ...x, productionType: undefined, company: undefined })); track("SelectProductionType", { production_type: p.value }); }} /><span>{p.label}</span></label>
          ))}
        </div>
        {err("productionType")}
      </fieldset>

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <div data-err="name"><label htmlFor="name" className={legend}>고객명<Req /></label><input id="name" name="name" autoComplete="name" maxLength={80} className="field" placeholder="홍길동" aria-invalid={!!errors.name} />{err("name")}</div>
        <div data-err="phone"><label htmlFor="phone" className={legend}>연락처<Req /></label><input id="phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" maxLength={30} className="field" placeholder="010-0000-0000" aria-invalid={!!errors.phone} />{err("phone")}</div>
        <div data-err="company"><label htmlFor="company" className={legend}>{company.label}{company.required ? <Req /> : <Opt />}</label><input id="company" name="company" autoComplete="organization" maxLength={120} className="field" aria-invalid={!!errors.company} />{err("company")}</div>
        <div data-err="email"><label htmlFor="email" className={legend}>이메일<Opt /></label><input id="email" name="email" type="email" inputMode="email" autoComplete="email" maxLength={200} className="field" placeholder="견적서를 받을 이메일" aria-invalid={!!errors.email} />{err("email")}</div>
      </div>

      {productionType && productionType !== "etc" && (
        <div className="mt-10 border-t border-line pt-6" aria-live="polite">
          <div className="flex items-baseline justify-between"><p className="text-[16px] font-bold text-burgundy">{typeLabel} 세부 정보</p><p className="text-[12px] text-sub">아는 범위에서만 선택해 주세요</p></div>
          <div className="mt-5 grid gap-6">
            {productionType === "teamwear" && (
              <div>
                <span className={legend}>선택 품목<Opt /></span>
                {cart.length ? (
                  <ul className="grid gap-1 rounded-xl border border-line bg-paper p-4 text-[14px]">
                    {cart.map((l, i) => <li key={i} className="flex justify-between gap-3"><span>{l.item} · {l.color} · {l.size}</span><span className="font-bold">{l.qty}장</span></li>)}
                    <li className="mt-1"><a href="#teamwear" className="text-[13px] text-sub underline">카탈로그에서 수정하기</a></li>
                  </ul>
                ) : <p className="text-[14px] text-sub">아직 담은 품목이 없습니다. <a href="#teamwear" className="underline">기성품 카탈로그에서 고르기</a></p>}
              </div>
            )}
            {(TYPE_QUESTIONS[productionType] ?? []).map((q) => q.kind === "text" ? (
              <div key={q.key}><label htmlFor={`q-${q.key}`} className={legend}>{q.label}<Opt /></label>
                <input id={`q-${q.key}`} maxLength={200} className="field" placeholder={q.placeholder} value={answers[q.key]?.[0] ?? ""} onChange={(e) => setAnswers((x) => ({ ...x, [q.key]: [e.target.value] }))} /></div>
            ) : (
              <fieldset key={q.key}><legend className={legend}>{q.label}<Opt />{q.kind === "check" && <span className="ml-2 text-[12px] font-normal text-sub">여러 개 선택 가능</span>}</legend>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{q.options!.map((o) => (
                  <label key={o} className="chip"><input type={q.kind === "check" ? "checkbox" : "radio"} name={`q-${q.key}`} value={o} checked={(answers[q.key] ?? []).includes(o)}
                    onChange={(e) => setAnswers((x) => { const cur = x[q.key] ?? []; return { ...x, [q.key]: q.kind === "radio" ? [o] : e.target.checked ? [...cur, o] : cur.filter((y) => y !== o) }; })} /><span>{o}</span></label>
                ))}</div>
              </fieldset>
            ))}
            {productionType !== "teamwear" && (
              <fieldset>
                <legend className={legend}>제작 품목<Opt /><span className="ml-2 text-[12px] font-normal text-sub">여러 개 선택 가능</span></legend>
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                  {ITEMS.map((it) => (
                    <label key={it} className="chip"><input type="checkbox" name="items" value={it} checked={items.includes(it)}
                      onChange={(e) => { const on = e.target.checked; setItems((cur) => (on ? [...cur, it] : cur.filter((x) => x !== it))); if (on) track("SelectItem", { item: it, location: "form" }); }} /><span>{it}</span></label>
                  ))}
                </div>
              </fieldset>
            )}
            <fieldset><legend className={legend}>{productionType === "teamwear" ? "총 수량" : "예상 제작 수량"}<Opt /></legend>
              <div className="grid grid-cols-3 gap-2">{QUANTITIES.map((q) => <label key={q.value} className="chip"><input type="radio" name="quantity" value={q.value} /><span>{q.label}</span></label>)}</div>
            </fieldset>
            <fieldset><legend className={legend}>총 제작 예산<Opt /><span className="ml-2 text-[12px] font-normal text-sub">예산에 맞춰 사양을 설계해 드려요</span></legend>
              <div className="grid grid-cols-3 gap-2">{BUDGETS.map((b) => <label key={b.value} className="chip"><input type="radio" name="budget" value={b.value} /><span>{b.label}</span></label>)}</div>
            </fieldset>
            <fieldset><legend className={legend}>{productionType === "teamwear" ? "필요한 시기" : "제작 희망 시기"}<Opt /></legend>
              <div className="grid grid-cols-3 gap-2">{DELIVERIES.map((d) => <label key={d} className="chip"><input type="radio" name="desiredDelivery" value={d} /><span>{d}</span></label>)}</div>
            </fieldset>
          </div>
        </div>
      )}

      <div className="mt-10 grid gap-6 border-t border-line pt-6">
        <div className="grid gap-6 md:grid-cols-2">
          <div><label htmlFor="kakaoId" className={legend}>카카오톡 ID<Opt /></label><input id="kakaoId" name="kakaoId" maxLength={60} className="field" placeholder="카톡으로 상담받고 싶다면" autoCapitalize="off" /></div>
          <div><label htmlFor="instagram" className={legend}>인스타그램 계정<Opt /></label><input id="instagram" name="instagram" maxLength={60} className="field" placeholder="@brand_name" autoCapitalize="off" /></div>
        </div>
        <div>
          <span className={legend}>디자인·참고 이미지<Opt /><span className="ml-2 text-[12px] font-normal text-sub">최대 {MAX_IMAGES}장</span></span>
          <input id="images" type="file" accept="image/jpeg,image/png,image/webp,image/heic" multiple className="peer sr-only" onChange={(e) => { onFiles(e.target.files); e.target.value = ""; }} />
          <label htmlFor="images" className="flex min-h-[92px] cursor-pointer flex-col items-center justify-center gap-1 border border-dashed border-[#b9b0a6] bg-paper px-4 text-center text-[14px] font-bold peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-burgundy">
            ＋ 이미지 올리기
            <span className="text-[12px] font-normal text-sub">손그림 스케치나 참고 사진도 괜찮아요 (JPG·PNG·WEBP)</span>
          </label>
          {images.length > 0 && (
            <ul className="mt-3 flex flex-wrap gap-3" aria-live="polite">
              {images.map((im, i) => (
                <li key={im.preview} className="relative h-20 w-20 border border-line bg-paper">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={im.preview} alt={`첨부 이미지 ${i + 1}`} className="h-full w-full object-cover" />
                  <button type="button" aria-label={`첨부 이미지 ${i + 1} 삭제`} onClick={() => setImages((cur) => cur.filter((_, j) => j !== i))}
                    className="absolute -right-2 -top-2 h-7 w-7 rounded-full bg-ink text-sm text-white">×</button>
                </li>
              ))}
            </ul>
          )}
          {fileNote && <p className="mt-2 text-[13px] text-sub" aria-live="polite">{fileNote}</p>}
        </div>
        <div><label htmlFor="message" className={legend}>추가 문의사항<Opt /></label>
          <textarea ref={msgRef} id="message" name="message" maxLength={3000} rows={5} className="field leading-relaxed" placeholder="원하는 소재, 핏, 프린트·자수 방식, 참고 브랜드, 목표 판매가 등을 자유롭게 적어 주세요." />
        </div>
      </div>

      <div className="mt-8 border-t border-line pt-6" data-err="privacyConsent">
        <label className="flex cursor-pointer items-start gap-3 text-[14px] font-bold leading-relaxed">
          <input type="checkbox" name="privacy" className="mt-0.5 h-5 w-5 shrink-0 accent-burgundy" onChange={() => setErrors((x) => ({ ...x, privacyConsent: undefined }))} />
          <span>
            [필수] 개인정보 수집·이용에 동의합니다.
            <span className="mt-1 block text-[12px] font-normal leading-[1.8] text-sub">수집 항목: 고객명 또는 브랜드명, 연락처(필수), 이메일 등 선택 입력 항목, 신청 일시와 유입 경로 · 이용 목적: 제작 상담과 견적 안내 · 보유 기간: 상담 종료일로부터 1년 보관 후 파기(삭제 요청 시 지체 없이 파기). 동의를 거부할 수 있으며, 거부 시 온라인 상담 신청은 할 수 없고 카카오톡이나 전화로 상담받으실 수 있습니다. <a href="/privacy" target="_blank" rel="noopener" className="underline">자세히 보기</a></span>
          </span>
        </label>
        {err("privacyConsent")}
      </div>

      <button type="submit" disabled={busy} className="btn-primary mt-6 w-full min-h-[60px] text-[16px] disabled:cursor-wait disabled:opacity-60">
        {busy ? "전송하고 있습니다…" : "상담 신청하기"}
      </button>
      {notice && <p role="alert" className={`mt-4 p-4 text-[14px] leading-relaxed ${notice.kind === "error" ? "bg-[#fdecea] text-[#8a1c14]" : "bg-burgundy-soft text-burgundy"}`}>{notice.text}</p>}
    </form>
  );
}
