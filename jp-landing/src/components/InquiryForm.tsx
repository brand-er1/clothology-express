"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { BUDGETS, DELIVERIES, ITEMS, MAX_IMAGES, PRODUCTION_TYPES, QUANTITIES } from "@/lib/inquiry";
import { getCookie, readAttribution } from "@/lib/attribution";
import { getConsent, track, trackLeadOnce } from "@/lib/tracking";
import type { Preset } from "./Cta";

type Img = { name: string; blob: Blob; preview: string };
type Errors = Partial<Record<"name" | "productionType" | "email" | "phone" | "privacyConsent" | "form", string>>;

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

function Req() { return <span className="ml-2 bg-burgundy px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-white">必須</span>; }
function Opt() { return <span className="ml-2 border border-[#cfc7bc] px-1.5 py-0.5 text-[10px] tracking-wider text-sub">任意</span>; }

export function InquiryForm({ lineSlot }: { lineSlot?: React.ReactNode }) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const t0 = useRef(Date.now());
  const started = useRef(false);
  const keyRef = useRef(newKey());
  const lastSig = useRef("");
  const [productionType, setProductionType] = useState("");
  const [items, setItems] = useState<string[]>([]);
  const [images, setImages] = useState<Img[]>([]);
  const [fileNote, setFileNote] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ kind: "error" | "info"; text: string } | null>(null);
  // サーバー描画と一致させるため、URL の ?test=1 はマウント後に読む(ハイドレーション不一致の防止)
  const [test, setTest] = useState(false);
  useEffect(() => { setTest(new URLSearchParams(location.search).get("test") === "1"); }, []);

  useEffect(() => {
    const onPreset = (e: Event) => {
      const p = (e as CustomEvent<Preset>).detail;
      if (p.item) setItems((cur) => (cur.includes(p.item!) ? cur : [...cur, p.item!]));
      if (p.productionType) { setProductionType(p.productionType); setErrors((x) => ({ ...x, productionType: undefined })); }
    };
    window.addEventListener("jp-preset", onPreset);
    return () => window.removeEventListener("jp-preset", onPreset);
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
    setFileNote([files.length > room ? `画像は${MAX_IMAGES}枚までです。` : "", bad.length ? `添付できなかったファイル: ${bad.join("、")}（JPG・PNG・WEBP、15MB以下）` : ""].filter(Boolean).join(" "));
  };

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (busy) return;
    const f = new FormData(e.currentTarget);
    const v = (k: string) => String(f.get(k) ?? "").trim();
    const next: Errors = {};
    if (!v("name")) next.name = "お名前を入力してください。";
    if (!productionType) next.productionType = "制作方法を選択してください。";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v("email"))) next.email = "メールアドレスの形式をご確認ください。";
    if (v("phone") && !/^[+0-9()\-\s]{8,30}$/.test(v("phone"))) next.phone = "電話番号の形式をご確認ください。";
    if (f.get("privacy") !== "on") next.privacyConsent = "個人情報の取り扱いへの同意が必要です。";
    setErrors(next); setNotice(null);
    if (Object.keys(next).length) {
      const first = formRef.current?.querySelector(`[data-err="${Object.keys(next)[0]}"]`) as HTMLElement | null;
      first?.scrollIntoView({ block: "center" }); (first?.querySelector("input") as HTMLInputElement | null)?.focus({ preventScroll: true });
      return;
    }
    const consent = getConsent() === "granted";
    const payload = {
      name: v("name"), company: v("company"), productionType, items, quantity: v("quantity") || undefined, budget: v("budget") || undefined,
      lineId: v("lineId"), phone: v("phone"), email: v("email"), instagram: v("instagram"), desiredDelivery: v("desiredDelivery") || undefined,
      message: v("message"), privacyConsent: true, trackingConsent: consent
    };
    // 内容が変わったら新しい送信キー、同じ内容の再送信は同じキー(サーバーで重複保存を防ぐ)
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
      sessionStorage.setItem("jp_inquiry_done", JSON.stringify({ id: out.id, duplicate: Boolean(out.duplicate), at: Date.now() }));
      keyRef.current = newKey(); lastSig.current = "";
      router.push("/thanks");
    } catch (err) {
      const user = (err as { user?: string }).user;
      const aborted = (err as Error).name === "AbortError";
      setNotice({ kind: "error", text: `${aborted ? "通信に時間がかかっています。" : user || "送信に失敗しました。"}入力内容は残っていますので、もう一度「無料相談を申し込む」を押してください。解決しない場合はLINEまたはメールでご連絡ください。` });
    } finally { clearTimeout(timer); setBusy(false); }
  };

  const err = (k: keyof Errors) => errors[k] ? <p className="mt-2 text-[13px] text-[#b3261e]" role="alert">{errors[k]}</p> : null;
  const legend = "mb-3 block text-[15px] font-bold";

  return (
    <form ref={formRef} onSubmit={onSubmit} onFocus={start} onChange={start} noValidate aria-label="無料相談のお申し込みフォーム" className="border border-ink bg-white p-5 md:p-10">
      {test && <p className="mb-6 bg-[#1f5f99] px-3 py-2 text-[13px] text-white">テストモード：保存はテストデータとして扱われ、広告の成果イベントは送信されません。</p>}
      <div className="absolute -left-[9999px] h-px w-px overflow-hidden" aria-hidden><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>

      <p className="label mb-6">Required</p>
      <div className="grid gap-6">
        <div data-err="name"><label htmlFor="name" className={legend}>お名前<Req /></label><input id="name" name="name" autoComplete="name" maxLength={80} className="field" placeholder="山田 花子" aria-invalid={!!errors.name} />{err("name")}</div>
        <div data-err="email"><label htmlFor="email" className={legend}>メールアドレス<Req /></label><input id="email" name="email" type="email" inputMode="email" autoComplete="email" maxLength={200} className="field" placeholder="example@mail.com" aria-invalid={!!errors.email} />{err("email")}</div>
        <fieldset data-err="productionType">
          <legend className={legend}>制作方法<Req /></legend>
          <div className="grid grid-cols-2 gap-2">
            {PRODUCTION_TYPES.map((p) => (
              <label key={p.value} className="chip"><input type="radio" name="productionType" value={p.value} checked={productionType === p.value}
                onChange={() => { setProductionType(p.value); setErrors((x) => ({ ...x, productionType: undefined })); track("SelectProductionType", { production_type: p.value }); }} /><span>{p.label}</span></label>
            ))}
          </div>
          {err("productionType")}
        </fieldset>
      </div>

      <div className="mt-10 flex items-baseline justify-between border-t border-line pt-6"><p className="label">Optional</p><p className="text-[12px] text-sub">わかる範囲でご記入ください</p></div>
      <div className="mt-5 grid gap-6">
        <fieldset>
          <legend className={legend}>制作したいアイテム<Opt /><span className="ml-2 text-[12px] font-normal text-sub">複数選択可</span></legend>
          <div className="grid grid-cols-3 gap-2">
            {ITEMS.map((it) => (
              <label key={it} className="chip"><input type="checkbox" name="items" value={it} checked={items.includes(it)}
                onChange={(e) => { const on = e.target.checked; setItems((cur) => (on ? [...cur, it] : cur.filter((x) => x !== it))); if (on) track("SelectItem", { item: it, location: "form" }); }} /><span>{it}</span></label>
            ))}
          </div>
        </fieldset>
        <fieldset><legend className={legend}>希望制作数量<Opt /></legend>
          <div className="grid grid-cols-3 gap-2">{QUANTITIES.map((q) => <label key={q.value} className="chip"><input type="radio" name="quantity" value={q.value} /><span>{q.label}</span></label>)}</div>
        </fieldset>
        <fieldset><legend className={legend}>ご予算（総額）<Opt /></legend>
          <div className="grid grid-cols-3 gap-2">{BUDGETS.map((b) => <label key={b.value} className="chip"><input type="radio" name="budget" value={b.value} /><span>{b.label}</span></label>)}</div>
        </fieldset>
        <div className="grid gap-6 md:grid-cols-2">
          <div><label htmlFor="company" className={legend}>ブランド名・会社名<Opt /></label><input id="company" name="company" autoComplete="organization" maxLength={120} className="field" /></div>
          <div><label htmlFor="lineId" className={legend}>LINE ID<Opt /></label><input id="lineId" name="lineId" maxLength={60} className="field" placeholder="LINE IDをお持ちの方" autoCapitalize="off" /></div>
          <div data-err="phone"><label htmlFor="phone" className={legend}>電話番号<Opt /></label><input id="phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" maxLength={30} className="field" placeholder="090-1234-5678" aria-invalid={!!errors.phone} />{err("phone")}</div>
          <div><label htmlFor="instagram" className={legend}>Instagramアカウント<Opt /></label><input id="instagram" name="instagram" maxLength={60} className="field" placeholder="@brand_name" autoCapitalize="off" /></div>
        </div>
        <fieldset><legend className={legend}>希望納期<Opt /></legend>
          <div className="grid grid-cols-3 gap-2">{DELIVERIES.map((d) => <label key={d} className="chip"><input type="radio" name="desiredDelivery" value={d} /><span>{d}</span></label>)}</div>
        </fieldset>
        <div>
          <span className={legend}>デザイン・参考画像<Opt /><span className="ml-2 text-[12px] font-normal text-sub">{MAX_IMAGES}枚まで</span></span>
          <input id="images" type="file" accept="image/jpeg,image/png,image/webp,image/heic" multiple className="peer sr-only" onChange={(e) => { onFiles(e.target.files); e.target.value = ""; }} />
          <label htmlFor="images" className="flex min-h-[92px] cursor-pointer flex-col items-center justify-center gap-1 border border-dashed border-[#b9b0a6] bg-paper px-4 text-center text-[14px] font-bold peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-burgundy">
            ＋ 画像を選択
            <span className="text-[12px] font-normal text-sub">手書きのラフや参考写真でも大丈夫です（JPG・PNG・WEBP）</span>
          </label>
          {images.length > 0 && (
            <ul className="mt-3 flex flex-wrap gap-3" aria-live="polite">
              {images.map((im, i) => (
                <li key={im.preview} className="relative h-20 w-20 border border-line bg-paper">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={im.preview} alt={`添付画像 ${i + 1}`} className="h-full w-full object-cover" />
                  <button type="button" aria-label={`添付画像 ${i + 1} を削除`} onClick={() => setImages((cur) => cur.filter((_, j) => j !== i))}
                    className="absolute -right-2 -top-2 h-7 w-7 rounded-full bg-ink text-sm text-white">×</button>
                </li>
              ))}
            </ul>
          )}
          {fileNote && <p className="mt-2 text-[13px] text-sub" aria-live="polite">{fileNote}</p>}
        </div>
        <div><label htmlFor="message" className={legend}>その他のご要望<Opt /></label>
          <textarea id="message" name="message" maxLength={3000} rows={5} className="field leading-relaxed" placeholder="作りたい服のイメージ、素材、参考ブランド、販売予定時期など、自由にご記入ください。" />
        </div>
      </div>

      <div className="mt-8 border-t border-line pt-6" data-err="privacyConsent">
        <label className="flex cursor-pointer items-start gap-3 text-[14px] font-bold leading-relaxed">
          <input type="checkbox" name="privacy" className="mt-0.5 h-5 w-5 shrink-0 accent-burgundy" onChange={() => setErrors((x) => ({ ...x, privacyConsent: undefined }))} />
          <span>
            <a href="/privacy" target="_blank" rel="noopener" className="underline underline-offset-4">プライバシーポリシー</a>（外国にある第三者への提供を含む）に同意のうえ送信します。
            <span className="mt-1 block text-[12px] font-normal text-sub">ご入力いただいた情報は、制作のご相談・お見積もりのご連絡に利用します。当社は大韓民国の事業者のため、情報は大韓民国に移転され、当社および委託先のクラウドサービスで管理します（<a href="/privacy#overseas" target="_blank" rel="noopener" className="underline">詳細</a>）。</span>
          </span>
        </label>
        {err("privacyConsent")}
      </div>

      <button type="submit" disabled={busy} className="btn-primary mt-6 w-full min-h-[60px] text-[16px] disabled:cursor-wait disabled:opacity-60">
        {busy ? "送信しています…" : "無料相談を申し込む"}
      </button>
      {notice && <p role="alert" className={`mt-4 p-4 text-[14px] leading-relaxed ${notice.kind === "error" ? "bg-[#fdecea] text-[#8a1c14]" : "bg-burgundy-soft text-burgundy"}`}>{notice.text}</p>}
      {lineSlot}
    </form>
  );
}
