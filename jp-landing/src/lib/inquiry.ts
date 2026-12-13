// 問い合わせフォームの選択肢と検証ルール。フォーム(ブラウザ)と API(サーバー)で共用する。
import { z } from "zod";

export const PRIVACY_VERSION = "2026-12-13";

export const PRODUCTION_TYPES = [
  { value: "original", label: "オリジナルアパレル制作", admin: "오리지널 자체제작" },
  { value: "print", label: "プリント・刺繍加工", admin: "프린트·자수 가공" },
  { value: "teamwear", label: "チームウェア・ユニフォーム", admin: "단체복·유니폼" },
  { value: "undecided", label: "まだ決まっていない", admin: "미정" }
] as const;

export const ITEMS = [
  "Tシャツ", "ロングTシャツ", "スウェット", "パーカー", "ジップパーカー", "シャツ",
  "パンツ", "スカート", "ジャケット", "コート", "ニット", "ユニフォーム", "その他"
] as const;

export const QUANTITIES = [
  { value: "lt20", label: "20着未満" },
  { value: "20-49", label: "20〜49着" },
  { value: "50-99", label: "50〜99着" },
  { value: "100-299", label: "100〜299着" },
  { value: "300plus", label: "300着以上" },
  { value: "undecided", label: "未定" }
] as const;

export const BUDGETS = [
  { value: "lt50k", label: "5万円未満" },
  { value: "50k-100k", label: "5万〜10万円" },
  { value: "100k-300k", label: "10万〜30万円" },
  { value: "300k-500k", label: "30万〜50万円" },
  { value: "500kplus", label: "50万円以上" },
  { value: "undecided", label: "未定" }
] as const;

export const DELIVERIES = ["1ヶ月以内", "1〜2ヶ月", "2〜3ヶ月", "3ヶ月以上先", "未定"] as const;

export const STATUSES = [
  { value: "new", admin: "신규 문의" },
  { value: "contacted", admin: "연락 완료" },
  { value: "in_progress", admin: "상담 진행 중" },
  { value: "quoted", admin: "견적 발송" },
  { value: "contracted", admin: "계약 완료" },
  { value: "closed", admin: "상담 종료" }
] as const;

export const MAX_IMAGES = 3;
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

const vals = <T extends readonly { value: string }[]>(list: T) => list.map((x) => x.value) as [T[number]["value"], ...T[number]["value"][]];
const optText = (max: number) =>
  z.string().trim().max(max, `${max}文字以内で入力してください。`).optional().transform((v) => (v ? v : undefined));

export const inquirySchema = z.object({
  submissionKey: z.string().regex(/^[A-Za-z0-9_-]{16,64}$/, "ページを再読み込みしてからお試しください。"),
  name: z.string().trim().min(1, "お名前を入力してください。").max(80, "お名前は80文字以内で入力してください。"),
  company: optText(120),
  productionType: z.enum(vals(PRODUCTION_TYPES), { message: "制作方法を選択してください。" }),
  items: z.array(z.enum(ITEMS)).max(ITEMS.length).default([]),
  quantity: z.enum(vals(QUANTITIES)).optional(),
  budget: z.enum(vals(BUDGETS)).optional(),
  lineId: optText(60),
  phone: z.string().trim().max(30).optional()
    .transform((v) => (v ? v : undefined))
    .refine((v) => !v || /^[+0-9()\-\s]{8,30}$/.test(v), "電話番号の形式をご確認ください。"),
  email: z.string().trim().toLowerCase().max(200).email("メールアドレスの形式をご確認ください。"),
  instagram: optText(60).transform((v) => v?.replace(/^@/, "")),
  desiredDelivery: z.enum(DELIVERIES).optional(),
  message: optText(3000),
  privacyConsent: z.literal(true, { message: "個人情報の取り扱いへの同意が必要です。" }),
  trackingConsent: z.boolean().default(false),
  // 流入情報
  attribution: z.object({
    utm_source: optText(150), utm_medium: optText(150), utm_campaign: optText(150),
    utm_content: optText(150), utm_term: optText(150), fbclid: optText(500),
    landing_url: optText(1000), referrer: optText(1000)
  }).prefault({}),
  fbp: optText(200),
  fbc: optText(600),
  // スパム対策
  website: z.string().max(0, "送信できませんでした。").optional(),
  elapsedMs: z.number().int().min(0),
  test: z.boolean().optional()
});

export type InquiryInput = z.input<typeof inquirySchema>;
export type Inquiry = z.output<typeof inquirySchema>;

/** 流入経路の表示名 (管理画面・分析用) */
export function trafficSource(a: { utm_source?: string; utm_medium?: string; fbclid?: string; referrer?: string }): string {
  const s = `${a.utm_source ?? ""} ${a.utm_medium ?? ""}`.toLowerCase();
  const r = (a.referrer ?? "").toLowerCase();
  if (/(^|\s)(ig|instagram)/.test(s)) return /paid|cpc|ads?\b|cpm/.test(s) ? "Meta広告(Instagram)" : "Instagram";
  if (/facebook|(^|\s)fb|meta/.test(s)) return "Meta広告";
  if (/google/.test(s)) return /cpc|paid|ads?\b/.test(s) ? "Google広告" : "Google";
  if (/line/.test(s)) return "LINE";
  if (/x\.com|twitter|(^|\s)x(\s|$)/.test(s)) return "X";
  if (/tiktok/.test(s)) return "TikTok";
  if (a.utm_source) return `その他(${a.utm_source})`;
  if (a.fbclid) return "Meta広告";
  if (/instagram\.com/.test(r)) return "Instagram";
  if (/facebook\.com/.test(r)) return "Facebook";
  if (/google\./.test(r)) return "Google検索";
  if (/yahoo\.co/.test(r)) return "Yahoo!検索";
  if (r) { try { return `その他(${new URL(r).hostname})`; } catch { return "その他"; } }
  return "直接";
}

/** 画像ファイルの先頭バイトで形式を確認する(拡張子・Content-Type の偽装対策) */
export function sniffImage(bytes: Uint8Array): (typeof IMAGE_TYPES)[number] | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return "image/png";
  if (bytes.length >= 12 && String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP") return "image/webp";
  return null;
}
export const UPLOAD_BUCKET = "jp-inquiry-uploads";
