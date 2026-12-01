import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { isUuid, validateLabApplication, validateLabConsents } from "../_shared/labApplication.ts";

/**
 * BRAND-ER LAB 무료 샘플 제작 신청 접수 (로그인한 회원만 가능).
 *
 * 요청: application/json
 *   { submissionKey, applicantName, phone, email, instagramId, consents: [{ key: "privacy", version, agreed }] }
 *   (2026-12-01 간소화 이전 화면이 보내던 multipart/form-data 의 payload 필드도 받는다. 그때 함께 오던 의류 · 디자인 ·
 *    제작 목적 · 촬영 참여 여부 값과 참고 이미지는 더 이상 받지 않으므로 무시한다.)
 *
 * 1) 입력 · 동의를 서버에서 다시 검증한다.
 * 2) 같은 submissionKey 가 이미 접수되었으면 기존 접수 번호를 돌려준다(중복 제출 방지).
 * 3) lab_create_application 으로 신청서와 동의 이력을 한 번에 저장한다.
 */

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

// 신청서는 텍스트뿐이다. 이전 화면이 이미지를 함께 보내는 경우까지 받아서 읽은 뒤 이미지는 버린다.
const MAX_REQUEST_BYTES = 60 * 1024 * 1024;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

const fail = (status: number, code: string, error: string, fields?: Record<string, string>) =>
  json({ ok: false, code, error, ...(fields ? { fields } : {}) }, status);

const sha256Hex = async (value: string) => {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
};

const clientIp = (req: Request) =>
  req.headers.get("cf-connecting-ip")
  ?? req.headers.get("x-real-ip")
  ?? req.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
  ?? null;

// lab_create_application 의 'LAB_<CODE>: 안내 문구' 오류를 HTTP 응답으로 바꾼다.
const DB_ERROR_STATUS: Record<string, number> = { LAB_RATE_LIMITED: 429, LAB_DUPLICATE: 409, LAB_CONSENT: 400, LAB_INVALID: 400, LAB_LOGIN_REQUIRED: 401 };

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") return fail(405, "METHOD", "허용되지 않은 요청입니다.");

  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  if (!supabaseUrl || !serviceKey) return fail(500, "CONFIG", "신청 서버 설정이 완료되지 않았습니다. 잠시 후 다시 시도해주세요.");
  const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });

  // 로그인한 회원만 신청할 수 있다. 비로그인 요청은 anon 키 토큰이라 사용자가 없다 → 401.
  const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  const { data: authData } = token
    ? await admin.auth.getUser(token).catch(() => ({ data: { user: null } }))
    : { data: { user: null } };
  const userId = authData?.user?.id ?? null;
  if (!userId) return fail(401, "LOGIN_REQUIRED", "로그인한 회원만 신청할 수 있습니다. 로그인 후 다시 신청해주세요.");

  const declaredLength = Number(req.headers.get("content-length") ?? "0");
  if (declaredLength > MAX_REQUEST_BYTES) return fail(413, "TOO_LARGE", "신청서를 읽지 못했습니다. 페이지를 새로고침한 뒤 다시 시도해주세요.");

  let payload: Record<string, unknown>;
  try {
    const contentType = (req.headers.get("content-type") ?? "").toLowerCase();
    const parsed = contentType.includes("multipart/form-data")
      ? JSON.parse(String((await req.formData()).get("payload") ?? ""))
      : await req.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("payload");
    payload = parsed as Record<string, unknown>;
  } catch {
    return fail(400, "BAD_REQUEST", "신청서를 읽지 못했습니다. 페이지를 새로고침한 뒤 다시 시도해주세요.");
  }

  const submissionKey = payload.submissionKey;
  if (!isUuid(submissionKey)) return fail(400, "BAD_REQUEST", "신청서 식별값이 올바르지 않습니다. 페이지를 새로고침해주세요.");

  // 이미 접수된 신청서(더블 클릭 · 응답 유실 후 재시도)는 새로 저장하지 않고 기존 결과를 돌려준다.
  const { data: existing, error: existingError } = await admin
    .from("lab_applications").select("application_no, created_at").eq("submission_key", submissionKey).eq("user_id", userId).maybeSingle();
  if (existingError) {
    console.error("lab: lookup failed", existingError.message);
    return fail(500, "SAVE_FAILED", "신청을 저장하지 못했습니다. 잠시 후 다시 시도해주세요.");
  }
  if (existing) return json({ ok: true, duplicate: true, applicationNo: existing.application_no, createdAt: existing.created_at });

  const validation = validateLabApplication(payload);
  if (!validation.ok) return fail(400, "INVALID", "입력 내용을 다시 확인해주세요.", validation.errors as Record<string, string>);
  const consents = validateLabConsents(payload.consents);
  if (!consents.ok) return fail(400, "CONSENT", consents.error);

  const ip = clientIp(req);
  const ipHash = ip ? await sha256Hex(`${Deno.env.get("LAB_IP_HASH_SALT") ?? serviceKey.slice(-24)}:${ip}`) : null;

  try {
    const { data, error } = await admin.rpc("lab_create_application", {
      p_payload: { ...validation.value, submissionKey, consents: consents.value },
      p_image_paths: [],
      p_ip_hash: ipHash,
      p_user_agent: (req.headers.get("user-agent") ?? "").slice(0, 500) || null,
      p_user_id: userId,
    });

    if (error) {
      const match = error.message.match(/^(LAB_[A-Z_]+):\s*(.+)$/s);
      if (match && DB_ERROR_STATUS[match[1]]) {
        const message = match[1] === "LAB_INVALID" ? match[2].replace(/\s*\(.*\)$/s, "") : match[2];
        return fail(DB_ERROR_STATUS[match[1]], match[1].replace(/^LAB_/, ""), message);
      }
      console.error("lab: save failed", error.message);
      return fail(500, "SAVE_FAILED", "신청을 저장하지 못했습니다. 잠시 후 다시 시도해주세요.");
    }

    const result = data as { application_no: string; created_at: string; duplicate: boolean };
    return json({ ok: true, duplicate: result.duplicate, applicationNo: result.application_no, createdAt: result.created_at }, result.duplicate ? 200 : 201);
  } catch (error) {
    console.error("lab: unexpected failure", error instanceof Error ? error.message : error);
    return fail(500, "SAVE_FAILED", "신청을 저장하지 못했습니다. 잠시 후 다시 시도해주세요.");
  }
});
