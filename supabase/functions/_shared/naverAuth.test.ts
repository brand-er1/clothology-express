import { assertEquals, assertThrows } from "jsr:@std/assert@1";
import {
  buildAuthorizeUrl,
  buildUserMetadata,
  formatNaverMobile,
  isAllowedRedirectUri,
  isValidState,
  parseAllowedOrigins,
  parseNaverProfile,
} from "./naverAuth.ts";

Deno.test("state 형식 검사", () => {
  assertEquals(isValidState("a".repeat(48)), true);
  assertEquals(isValidState("short"), false);
  assertEquals(isValidState("bad state with spaces!!"), false);
  assertEquals(isValidState(undefined), false);
});

Deno.test("콜백 주소 허용 규칙", () => {
  assertEquals(isAllowedRedirectUri("https://brander.co.kr/auth/naver/callback", []), true);
  assertEquals(isAllowedRedirectUri("http://localhost:8080/auth/naver/callback", []), true);
  assertEquals(isAllowedRedirectUri("http://evil.example/auth/naver/callback", []), false);
  assertEquals(isAllowedRedirectUri("https://brander.co.kr/auth/callback", []), false);
  assertEquals(isAllowedRedirectUri("https://brander.co.kr/auth/naver/callback?x=1", []), false);
  const allowed = parseAllowedOrigins("https://brander.co.kr/, http://localhost:8080");
  assertEquals(allowed, ["https://brander.co.kr", "http://localhost:8080"]);
  assertEquals(isAllowedRedirectUri("https://other.example/auth/naver/callback", allowed), false);
  assertEquals(isAllowedRedirectUri("https://brander.co.kr/auth/naver/callback", allowed), true);
});

Deno.test("네이버 로그인 주소", () => {
  const url = new URL(buildAuthorizeUrl("cid", "https://brander.co.kr/auth/naver/callback", "s".repeat(20)));
  assertEquals(url.origin + url.pathname, "https://nid.naver.com/oauth2.0/authorize");
  assertEquals(url.searchParams.get("response_type"), "code");
  assertEquals(url.searchParams.get("client_id"), "cid");
  assertEquals(url.searchParams.get("state"), "s".repeat(20));
});

Deno.test("네이버 프로필 정리 · 회원 메타데이터", () => {
  const profile = parseNaverProfile({
    resultcode: "00",
    message: "success",
    response: { id: "abc", email: "User@Naver.com", name: "홍길동", profile_image: "https://img", mobile: "010-1234-5678" },
  });
  assertEquals(profile.email, "user@naver.com");
  assertEquals(buildUserMetadata(profile), {
    full_name: "홍길동",
    name: "홍길동",
    avatar_url: "https://img",
    phone_number: "010-1234-5678",
    provider: "naver",
    naver_id: "abc",
  });
  assertThrows(() => parseNaverProfile({ resultcode: "00", response: { id: "abc" } }), Error, "이메일");
  assertThrows(() => parseNaverProfile({ resultcode: "024", message: "Authentication failed" }));
});

Deno.test("휴대폰 번호 형식", () => {
  assertEquals(formatNaverMobile("+82 10-1234-5678"), "010-1234-5678");
  assertEquals(formatNaverMobile("02-123-4567"), null);
  assertEquals(formatNaverMobile(null), null);
});
