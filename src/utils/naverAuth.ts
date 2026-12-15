import { FunctionsHttpError } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import { getAppUrl } from "@/utils/appUrl";

// 네이버 로그인은 Supabase 기본 제공자가 아니라 Edge Function(naver-login)을 거친다.
// 팝업과 본 창이 같은 출처라 state 는 localStorage 로 주고받는다.
const STATE_KEY = "naverOAuthState";

export const NAVER_CALLBACK_PATH = "/auth/naver/callback";
export const getNaverRedirectUri = () => getAppUrl(NAVER_CALLBACK_PATH);

const createState = () => {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
};

const readFunctionError = async (error: unknown, fallback: string) => {
  if (error instanceof FunctionsHttpError) {
    const body = await error.context.json().catch(() => null) as { error?: string } | null;
    if (body?.error) return body.error;
  }
  return error instanceof Error && error.message ? error.message : fallback;
};

/** 네이버 로그인 화면 주소를 받아 온다. */
export const getNaverLoginUrl = async (): Promise<string> => {
  const state = createState();
  localStorage.setItem(STATE_KEY, state);
  const { data, error } = await supabase.functions.invoke("naver-login", {
    body: { action: "authorize", state, redirectUri: getNaverRedirectUri() },
  });
  if (error || !data?.url) throw new Error(await readFunctionError(error, "네이버 로그인 주소를 가져오지 못했습니다."));
  return data.url as string;
};

/** 콜백에서 받은 code · state 로 Supabase 세션을 만든다. */
export const completeNaverLogin = async (code: string, state: string) => {
  const expected = localStorage.getItem(STATE_KEY);
  localStorage.removeItem(STATE_KEY);
  if (!expected || expected !== state) {
    throw new Error("로그인 요청이 만료되었거나 올바르지 않습니다. 다시 시도해주세요.");
  }

  const { data, error } = await supabase.functions.invoke("naver-login", {
    body: { action: "exchange", code, state, redirectUri: getNaverRedirectUri() },
  });
  if (error || !data?.token_hash) throw new Error(await readFunctionError(error, "네이버 로그인에 실패했습니다."));

  const { data: verified, error: verifyError } = await supabase.auth.verifyOtp({
    type: "magiclink",
    token_hash: data.token_hash as string,
  });
  if (verifyError || !verified.session) throw verifyError ?? new Error("로그인 세션을 만들지 못했습니다.");
  return verified.session;
};
