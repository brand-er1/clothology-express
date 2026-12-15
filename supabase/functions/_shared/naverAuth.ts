// 네이버 로그인(OAuth 2.0) 도우미. Supabase Auth 가 네이버를 기본 지원하지 않아
// Edge Function(naver-login)이 네이버 토큰 교환 · 프로필 조회를 대신하고,
// 그 결과로 Supabase 매직링크 토큰을 발급해 브라우저가 세션을 만든다.

import { formatLabPhone, normalizeLabPhone } from "./labApplication.ts";

export const NAVER_AUTHORIZE_URL = "https://nid.naver.com/oauth2.0/authorize";
export const NAVER_TOKEN_URL = "https://nid.naver.com/oauth2.0/token";
export const NAVER_PROFILE_URL = "https://openapi.naver.com/v1/nid/me";

export type NaverProfile = {
  id: string;
  email: string;
  name: string | null;
  nickname: string | null;
  profileImage: string | null;
  mobile: string | null;
};

const STATE_PATTERN = /^[A-Za-z0-9_-]{16,128}$/;

export const isValidState = (state: unknown): state is string =>
  typeof state === "string" && STATE_PATTERN.test(state);

/**
 * 콜백 주소는 허용된 사이트 주소의 /auth/naver/callback 만 받는다.
 * allowedOrigins 가 비어 있으면 https 주소(로컬은 http://localhost)만 허용한다.
 * 네이버 개발자센터에 등록된 Callback URL 과도 일치해야 실제로 동작한다.
 */
export const isAllowedRedirectUri = (redirectUri: unknown, allowedOrigins: string[]): redirectUri is string => {
  if (typeof redirectUri !== "string") return false;
  let url: URL;
  try {
    url = new URL(redirectUri);
  } catch {
    return false;
  }
  if (url.search || url.hash || url.username || url.password) return false;
  if (!url.pathname.endsWith("/auth/naver/callback")) return false;
  if (allowedOrigins.length > 0) return allowedOrigins.includes(url.origin);
  const isLocal = url.hostname === "localhost" || url.hostname === "127.0.0.1";
  return url.protocol === "https:" || (isLocal && url.protocol === "http:");
};

export const parseAllowedOrigins = (raw: string | undefined | null): string[] =>
  (raw ?? "")
    .split(",")
    .map((value) => value.trim().replace(/\/$/, ""))
    .filter(Boolean);

export const buildAuthorizeUrl = (clientId: string, redirectUri: string, state: string) => {
  const url = new URL(NAVER_AUTHORIZE_URL);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("client_id", clientId);
  url.searchParams.set("redirect_uri", redirectUri);
  url.searchParams.set("state", state);
  return url.toString();
};

export const buildTokenUrl = (clientId: string, clientSecret: string, code: string, state: string) => {
  const url = new URL(NAVER_TOKEN_URL);
  url.searchParams.set("grant_type", "authorization_code");
  url.searchParams.set("client_id", clientId);
  url.searchParams.set("client_secret", clientSecret);
  url.searchParams.set("code", code);
  url.searchParams.set("state", state);
  return url.toString();
};

const asString = (value: unknown) => (typeof value === "string" && value.trim() ? value.trim() : null);

/** 네이버 프로필 응답(/v1/nid/me)을 정리한다. 이메일이 없으면 가입시킬 수 없어 오류로 본다. */
export const parseNaverProfile = (payload: unknown): NaverProfile => {
  const body = (payload ?? {}) as { resultcode?: unknown; message?: unknown; response?: Record<string, unknown> };
  if (body.resultcode !== "00" || !body.response) {
    throw new Error(`네이버 프로필을 불러오지 못했습니다. (${asString(body.message) ?? "알 수 없는 오류"})`);
  }
  const profile = body.response;
  const id = asString(profile.id);
  if (!id) throw new Error("네이버 회원 식별자를 받지 못했습니다.");
  const email = asString(profile.email)?.toLowerCase() ?? null;
  if (!email) {
    throw new Error("네이버 이메일 제공에 동의해야 가입할 수 있습니다. 네이버 로그인 화면에서 이메일 제공에 동의해주세요.");
  }
  return {
    id,
    email,
    name: asString(profile.name),
    nickname: asString(profile.nickname),
    profileImage: asString(profile.profile_image),
    mobile: asString(profile.mobile),
  };
};

/** 네이버 휴대폰 번호를 사이트 형식(010-1234-5678)으로 맞춘다. 한국 휴대폰 번호가 아니면 버린다. */
export const formatNaverMobile = (mobile: string | null): string | null =>
  normalizeLabPhone(mobile) ? formatLabPhone(mobile) : null;

export const buildUserMetadata = (profile: NaverProfile) => {
  const displayName = profile.name ?? profile.nickname;
  const phone = formatNaverMobile(profile.mobile);
  return {
    full_name: displayName,
    name: displayName,
    avatar_url: profile.profileImage,
    ...(phone ? { phone_number: phone } : {}),
    provider: "naver",
    naver_id: profile.id,
  };
};
