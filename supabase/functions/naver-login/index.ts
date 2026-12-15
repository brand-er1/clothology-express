import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import {
  buildAuthorizeUrl,
  buildTokenUrl,
  buildUserMetadata,
  isAllowedRedirectUri,
  isValidState,
  NAVER_PROFILE_URL,
  parseAllowedOrigins,
  parseNaverProfile,
} from "../_shared/naverAuth.ts";

/**
 * 네이버 로그인.
 *  - action "authorize": 네이버 로그인 화면 주소를 돌려준다(Client ID 는 서버에만 둔다).
 *  - action "exchange": 네이버 인가 코드를 받아 회원을 찾거나 만들고, Supabase 매직링크 토큰(token_hash)을 돌려준다.
 *    브라우저는 supabase.auth.verifyOtp({ type: "magiclink", token_hash }) 로 세션을 만든다.
 *
 * 필요한 Supabase 시크릿: NAVER_CLIENT_ID, NAVER_CLIENT_SECRET
 * 선택: NAVER_ALLOWED_ORIGINS (쉼표로 구분한 사이트 주소. 예: https://brander.co.kr,http://localhost:8080)
 */

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

class UserFacingError extends Error {}

const getConfig = () => {
  const clientId = Deno.env.get("NAVER_CLIENT_ID")?.trim();
  const clientSecret = Deno.env.get("NAVER_CLIENT_SECRET")?.trim();
  if (!clientId || !clientSecret) {
    throw new UserFacingError("네이버 로그인이 아직 설정되지 않았습니다. 관리자에게 문의해주세요.");
  }
  return { clientId, clientSecret, allowedOrigins: parseAllowedOrigins(Deno.env.get("NAVER_ALLOWED_ORIGINS")) };
};

const isAlreadyRegistered = (error: { status?: number; code?: string; message?: string }) =>
  error.code === "email_exists" || error.status === 422 || /already (been )?registered/i.test(error.message ?? "");

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "POST 요청만 받습니다." }, 405);

  try {
    const body = await req.json().catch(() => ({})) as Record<string, unknown>;
    const { clientId, clientSecret, allowedOrigins } = getConfig();

    if (!isValidState(body.state)) throw new UserFacingError("잘못된 로그인 요청입니다. 다시 시도해주세요.");
    if (!isAllowedRedirectUri(body.redirectUri, allowedOrigins)) {
      throw new UserFacingError("허용되지 않은 로그인 주소입니다.");
    }

    if (body.action === "authorize") {
      return json({ url: buildAuthorizeUrl(clientId, body.redirectUri, body.state) });
    }

    if (body.action !== "exchange") throw new UserFacingError("알 수 없는 요청입니다.");
    if (typeof body.code !== "string" || !body.code || body.code.length > 512) {
      throw new UserFacingError("네이버 인가 코드가 없습니다. 다시 시도해주세요.");
    }

    // 1) 인가 코드 → 네이버 접근 토큰
    const tokenResponse = await fetch(buildTokenUrl(clientId, clientSecret, body.code, body.state), { method: "POST" });
    const token = await tokenResponse.json().catch(() => ({})) as Record<string, unknown>;
    if (!tokenResponse.ok || typeof token.access_token !== "string") {
      console.error("naver token error", tokenResponse.status, token.error, token.error_description);
      throw new UserFacingError("네이버 인증에 실패했습니다. 다시 시도해주세요.");
    }

    // 2) 네이버 회원 프로필
    const profileResponse = await fetch(NAVER_PROFILE_URL, {
      headers: { Authorization: `Bearer ${token.access_token}` },
    });
    let profile;
    try {
      profile = parseNaverProfile(await profileResponse.json().catch(() => null));
    } catch (error) {
      throw new UserFacingError(error instanceof Error ? error.message : "네이버 프로필을 불러오지 못했습니다.");
    }

    // 3) Supabase 회원 찾기 · 만들기
    const admin = createClient(Deno.env.get("SUPABASE_URL") ?? "", Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "", {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const metadata = buildUserMetadata(profile);
    const created = await admin.auth.admin.createUser({
      email: profile.email,
      email_confirm: true,
      user_metadata: metadata,
      app_metadata: { provider: "naver", providers: ["naver"], naver_id: profile.id },
    });
    if (created.error && !isAlreadyRegistered(created.error)) {
      console.error("naver createUser error", created.error);
      throw new UserFacingError("회원 정보를 만들지 못했습니다. 잠시 후 다시 시도해주세요.");
    }

    // 4) 로그인용 1회성 토큰 (메일은 보내지 않는다)
    const link = await admin.auth.admin.generateLink({ type: "magiclink", email: profile.email });
    if (link.error || !link.data?.properties?.hashed_token || !link.data.user) {
      console.error("naver generateLink error", link.error);
      throw new UserFacingError("로그인 처리에 실패했습니다. 잠시 후 다시 시도해주세요.");
    }

    // 이미 가입된 이메일: 다른 네이버 계정이 묶여 있으면 막고, 처음이면 네이버 계정을 연결한다.
    const user = link.data.user;
    if (!created.data?.user) {
      const appMetadata = (user.app_metadata ?? {}) as Record<string, unknown>;
      const linkedNaverId = appMetadata.naver_id;
      if (linkedNaverId && linkedNaverId !== profile.id) {
        throw new UserFacingError("이 이메일은 다른 네이버 계정과 연결되어 있습니다.");
      }
      if (!linkedNaverId) {
        const providers = Array.isArray(appMetadata.providers) ? appMetadata.providers as string[] : [];
        await admin.auth.admin.updateUserById(user.id, {
          app_metadata: {
            ...appMetadata,
            naver_id: profile.id,
            providers: Array.from(new Set([...providers, "naver"])),
          },
        });
      }
    }

    return json({ token_hash: link.data.properties.hashed_token, email: profile.email, is_new_user: Boolean(created.data?.user) });
  } catch (error) {
    if (error instanceof UserFacingError) return json({ error: error.message }, 400);
    console.error("naver-login error", error);
    return json({ error: "네이버 로그인 중 오류가 발생했습니다." }, 500);
  }
});
