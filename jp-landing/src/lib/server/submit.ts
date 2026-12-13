// 問い合わせ保存の本体。Supabase などの外部依存は deps で受け取り、単体テストできるようにしている。
import { createHash } from "node:crypto";
import { inquirySchema, sniffImage, trafficSource, MAX_IMAGES, MAX_IMAGE_BYTES, PRIVACY_VERSION, type Inquiry } from "../inquiry.ts";

export type Upload = { name: string; type: string; bytes: Uint8Array };
export type Attachment = { path: string; name: string; type: string; size: number };
export type InquiryRow = Record<string, unknown> & { submission_key: string; email: string };

export interface SubmitDeps {
  findIdByKey(key: string): Promise<string | null>;
  countRecentByIp(ipHash: string, sinceIso: string): Promise<number>;
  findRecentByEmail(email: string, sinceIso: string): Promise<string | null>;
  upload(path: string, bytes: Uint8Array, type: string): Promise<void>;
  removeUploads(paths: string[]): Promise<void>;
  insert(row: InquiryRow): Promise<{ id: string } | { duplicate: true }>;
  afterSave?(ctx: { id: string; row: InquiryRow; inquiry: Inquiry; clientIp: string | null }): void;
  now?(): Date;
  ipSalt?: string;
}

export type SubmitResult =
  | { status: 200; body: { ok: true; id: string; duplicate?: true } }
  | { status: 400 | 413 | 429 | 500; body: { ok: false; error: string; fields?: Record<string, string> } };

export const LIMITS = { minElapsedMs: 3000, perIp10Min: 5, emailResubmitMinutes: 10, maxTotalBytes: 4_200_000 };

const fail = (status: 400 | 413 | 429 | 500, error: string, fields?: Record<string, string>): SubmitResult => ({ status, body: { ok: false, error, fields } });

export async function submitInquiry(raw: unknown, uploads: Upload[], meta: { ip: string | null; userAgent: string | null }, deps: SubmitDeps): Promise<SubmitResult> {
  const parsed = inquirySchema.safeParse(raw);
  if (!parsed.success) {
    const fields: Record<string, string> = {};
    for (const issue of parsed.error.issues) fields[String(issue.path[0] ?? "form")] ??= issue.message;
    return fail(400, Object.values(fields)[0] ?? "入力内容をご確認ください。", fields);
  }
  const q = parsed.data;
  // スパム対策: 隠し項目に入力がある / ページ表示から 3 秒未満の送信
  if (q.website) return fail(400, "送信できませんでした。");
  if (q.elapsedMs < LIMITS.minElapsedMs) return fail(400, "少し時間をおいてから、もう一度送信してください。");

  // 画像
  if (uploads.length > MAX_IMAGES) return fail(400, `画像は${MAX_IMAGES}枚まで添付できます。`);
  if (uploads.reduce((n, u) => n + u.bytes.length, 0) > LIMITS.maxTotalBytes) return fail(413, "添付画像の合計サイズが大きすぎます。枚数を減らしてお試しください。");
  for (const u of uploads) {
    if (u.bytes.length > MAX_IMAGE_BYTES) return fail(413, "1枚あたり5MB以下の画像を添付してください。");
    if (!sniffImage(u.bytes)) return fail(400, "JPG・PNG・WEBP形式の画像を添付してください。");
  }

  const now = deps.now?.() ?? new Date();
  const ipHash = meta.ip ? createHash("sha256").update(`${deps.ipSalt ?? ""}:${meta.ip}`).digest("hex").slice(0, 32) : null;

  // 同じ送信キー(ダブルクリック・通信失敗後の再送) → 既存の受付として成功を返す
  const existing = await deps.findIdByKey(q.submissionKey);
  if (existing) return { status: 200, body: { ok: true, id: existing, duplicate: true } };

  if (ipHash && !q.test) {
    const since = new Date(now.getTime() - 10 * 60_000).toISOString();
    if ((await deps.countRecentByIp(ipHash, since)) >= LIMITS.perIp10Min)
      return fail(429, "短時間に多くのお問い合わせを受け付けたため、しばらく時間をおいてお試しください。");
  }
  // 同じメールアドレスで 10 分以内の再送信 → 二重送信として新しい行は作らない
  const recent = await deps.findRecentByEmail(q.email, new Date(now.getTime() - LIMITS.emailResubmitMinutes * 60_000).toISOString());
  if (recent) return { status: 200, body: { ok: true, id: recent, duplicate: true } };

  const month = now.toISOString().slice(0, 7).replace("-", "/");
  const attachments: Attachment[] = [];
  try {
    for (const [i, u] of uploads.entries()) {
      const type = sniffImage(u.bytes)!;
      const ext = type === "image/png" ? "png" : type === "image/webp" ? "webp" : "jpg";
      const path = `${q.test ? "test/" : ""}${month}/${q.submissionKey}/${i + 1}.${ext}`;
      await deps.upload(path, u.bytes, type);
      attachments.push({ path, name: u.name.slice(0, 120), type, size: u.bytes.length });
    }
  } catch (e) {
    console.error("upload failed", e);
    await deps.removeUploads(attachments.map((a) => a.path)).catch(() => {});
    return fail(500, "画像のアップロードに失敗しました。時間をおいて再度お試しいただくか、画像なしで送信してください。");
  }

  const a = q.attribution;
  const row: InquiryRow = {
    submission_key: q.submissionKey,
    name: q.name, company: q.company ?? null, email: q.email, phone: q.phone ?? null,
    line_id: q.lineId ?? null, instagram: q.instagram ?? null,
    production_type: q.productionType, items: q.items, quantity: q.quantity ?? null, budget: q.budget ?? null,
    desired_delivery: q.desiredDelivery ?? null, message: q.message ?? null, attachments,
    traffic_source: trafficSource(a),
    utm_source: a.utm_source ?? null, utm_medium: a.utm_medium ?? null, utm_campaign: a.utm_campaign ?? null,
    utm_content: a.utm_content ?? null, utm_term: a.utm_term ?? null, fbclid: a.fbclid ?? null,
    fbp: q.trackingConsent ? q.fbp ?? null : null, fbc: q.trackingConsent ? q.fbc ?? null : null,
    landing_url: a.landing_url ?? null, referrer: a.referrer ?? null,
    user_agent: meta.userAgent?.slice(0, 400) ?? null, ip_hash: ipHash,
    privacy_consent: true, privacy_version: PRIVACY_VERSION, tracking_consent: q.trackingConsent,
    is_test: q.test === true
  };

  let saved: { id: string } | { duplicate: true };
  try {
    saved = await deps.insert(row);
  } catch (e) {
    console.error("insert failed", e);
    await deps.removeUploads(attachments.map((x) => x.path)).catch(() => {});
    return fail(500, "送信に失敗しました。時間をおいて再度お試しください。");
  }
  if ("duplicate" in saved) {
    await deps.removeUploads(attachments.map((x) => x.path)).catch(() => {});
    const id = (await deps.findIdByKey(q.submissionKey)) ?? "";
    return { status: 200, body: { ok: true, id, duplicate: true } };
  }
  deps.afterSave?.({ id: saved.id, row, inquiry: q, clientIp: meta.ip });
  return { status: 200, body: { ok: true, id: saved.id } };
}
