// 상담 신청 저장 본체. Supabase 같은 외부 의존성은 deps로 받아 단위 테스트할 수 있게 했다.
import { createHash } from "node:crypto";
import { inquirySchema, sniffImage, trafficSource, composeMessage, PRODUCTION_TYPES, MAX_IMAGES, MAX_IMAGE_BYTES, PRIVACY_VERSION, type Inquiry } from "../inquiry.ts";

export type Upload = { name: string; type: string; bytes: Uint8Array };
export type Attachment = { path: string; name: string; type: string; size: number };
export type InquiryRow = Record<string, unknown> & { submission_key: string; phone: string };

export interface SubmitDeps {
  findIdByKey(key: string): Promise<string | null>;
  countRecentByIp(ipHash: string, sinceIso: string): Promise<number>;
  findRecentByPhone(phone: string, sinceIso: string): Promise<string | null>;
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

export const LIMITS = { minElapsedMs: 3000, perIp10Min: 5, resubmitMinutes: 10, maxTotalBytes: 4_200_000 };

const fail = (status: 400 | 413 | 429 | 500, error: string, fields?: Record<string, string>): SubmitResult => ({ status, body: { ok: false, error, fields } });

export async function submitInquiry(raw: unknown, uploads: Upload[], meta: { ip: string | null; userAgent: string | null }, deps: SubmitDeps): Promise<SubmitResult> {
  const parsed = inquirySchema.safeParse(raw);
  if (!parsed.success) {
    const fields: Record<string, string> = {};
    for (const issue of parsed.error.issues) fields[String(issue.path[0] ?? "form")] ??= issue.message;
    return fail(400, Object.values(fields)[0] ?? "입력 내용을 확인해 주세요.", fields);
  }
  const q = parsed.data;
  // 스팸 방지: 숨김 항목에 입력이 있거나, 페이지를 연 지 3초 안에 전송
  if (q.website) return fail(400, "전송하지 못했습니다.");
  if (q.elapsedMs < LIMITS.minElapsedMs) return fail(400, "잠시 후 다시 전송해 주세요.");

  // 이미지
  if (uploads.length > MAX_IMAGES) return fail(400, `이미지는 ${MAX_IMAGES}장까지 첨부할 수 있습니다.`);
  if (uploads.reduce((n, u) => n + u.bytes.length, 0) > LIMITS.maxTotalBytes) return fail(413, "첨부 이미지 용량이 너무 큽니다. 장수를 줄여 다시 시도해 주세요.");
  for (const u of uploads) {
    if (u.bytes.length > MAX_IMAGE_BYTES) return fail(413, "한 장당 5MB 이하의 이미지를 첨부해 주세요.");
    if (!sniffImage(u.bytes)) return fail(400, "JPG·PNG·WEBP 형식의 이미지를 첨부해 주세요.");
  }

  const now = deps.now?.() ?? new Date();
  const ipHash = meta.ip ? createHash("sha256").update(`${deps.ipSalt ?? ""}:${meta.ip}`).digest("hex").slice(0, 32) : null;

  // 같은 전송 키(더블 클릭·통신 실패 후 재전송) → 기존 접수 건으로 성공 응답
  const existing = await deps.findIdByKey(q.submissionKey);
  if (existing) return { status: 200, body: { ok: true, id: existing, duplicate: true } };

  if (ipHash && !q.test) {
    const since = new Date(now.getTime() - 10 * 60_000).toISOString();
    if ((await deps.countRecentByIp(ipHash, since)) >= LIMITS.perIp10Min)
      return fail(429, "짧은 시간에 신청이 많이 접수되었습니다. 잠시 후 다시 시도해 주세요.");
  }
  // 같은 전화번호로 10분 안에 다시 전송 → 중복 전송으로 보고 새 행을 만들지 않음
  const recent = await deps.findRecentByPhone(q.phone, new Date(now.getTime() - LIMITS.resubmitMinutes * 60_000).toISOString());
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
    return fail(500, "이미지 업로드에 실패했습니다. 잠시 후 다시 시도하시거나 이미지 없이 전송해 주세요.");
  }

  const a = q.attribution;
  const row: InquiryRow = {
    submission_key: q.submissionKey,
    name: q.name, company: q.company ?? null, email: q.email ?? null, phone: q.phone,
    kakao_id: q.kakaoId ?? null, instagram: q.instagram ?? null,
    production_type: q.productionType, items: q.items, quantity: q.quantity ?? null, budget: q.budget ?? null,
    desired_delivery: q.desiredDelivery ?? null, message: composeMessage(q.details, q.message) ?? null, attachments,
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
    try {
      saved = await deps.insert(row);
    } catch (e) {
      // DB에 새 상담 유형 마이그레이션이 아직 적용되지 않은 경우(check 제약 위반) → 옛 값으로 저장하고 실제 유형은 문의 내용 맨 앞에 남긴다
      const t = PRODUCTION_TYPES.find((x) => x.value === row.production_type);
      if ((e as { code?: string })?.code !== "23514" || !t || t.legacy === t.value) throw e;
      console.warn("production_type check failed; saving with legacy type", t.value);
      row.production_type = t.legacy;
      row.message = [`[상담 유형] ${t.label}`, row.message].filter(Boolean).join("\n").slice(0, 3000);
      saved = await deps.insert(row);
    }
  } catch (e) {
    console.error("insert failed", e);
    await deps.removeUploads(attachments.map((x) => x.path)).catch(() => {});
    return fail(500, "전송에 실패했습니다. 잠시 후 다시 시도해 주세요.");
  }
  if ("duplicate" in saved) {
    await deps.removeUploads(attachments.map((x) => x.path)).catch(() => {});
    const id = (await deps.findIdByKey(q.submissionKey)) ?? "";
    return { status: 200, body: { ok: true, id, duplicate: true } };
  }
  deps.afterSave?.({ id: saved.id, row, inquiry: q, clientIp: meta.ip });
  return { status: 200, body: { ok: true, id: saved.id } };
}
