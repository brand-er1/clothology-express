import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { buildLeadEvent } from "../../src/lib/server/capi-event.ts";
import { toCsv, csvCell, type InquiryRow } from "../../src/lib/admin-csv.ts";

const sha = (s: string) => createHash("sha256").update(s).digest("hex");

test("CAPI Lead: event_id는 브라우저 픽셀과 같은 전송 키, 전화·이메일은 해시(한국 번호는 82 형식)", () => {
  const e = buildLeadEvent({ eventId: "key_1234567890abcdef", email: " Gildong@Example.KR ", phone: "010-1234-5678", fbp: "fb.1.1.1", fbc: "fb.1.1.c", ip: "203.0.113.5", userAgent: "UA", url: "https://kr.example/", contentName: "오리지널 의류 제작", nowSec: 1 });
  assert.equal(e.event_name, "Lead"); assert.equal(e.event_id, "key_1234567890abcdef"); assert.equal(e.action_source, "website");
  assert.deepEqual(e.user_data.em, [sha("gildong@example.kr")]);
  assert.deepEqual(e.user_data.ph, [sha("821012345678")]);
  assert.deepEqual(e.user_data.country, [sha("kr")]);
  assert.equal(e.user_data.fbp, "fb.1.1.1"); assert.equal(e.user_data.fbc, "fb.1.1.c");
  assert.ok(!JSON.stringify(e).includes("Gildong") && !JSON.stringify(e).includes("1234-5678"), "평문 개인정보 없음");
  assert.equal(buildLeadEvent({ eventId: "k_1234567890abcdef", phone: "010-1111-2222", contentName: "x" }).user_data.em, undefined, "이메일이 없으면 em 생략");
});

test("CSV: 수식 주입 방지와 이스케이프", () => {
  assert.equal(csvCell("=HYPERLINK(1)"), "'=HYPERLINK(1)");
  assert.equal(csvCell("+81 90"), "'+81 90");
  assert.equal(csvCell('a,"b"\nc'), '"a,""b""\nc"');
  const row = { id: "u1", created_at: "2026-12-13T00:00:00Z", name: "홍길동", company: null, email: null, phone: "010-1234-5678", kakao_id: "gildong", instagram: null, production_type: "teamwear", items: ["반팔·긴팔 티셔츠", "맨투맨"], quantity: "50-99", budget: "undecided", desired_delivery: null, message: "-안녕하세요", attachments: [], traffic_source: "직접 방문", utm_source: null, utm_medium: null, utm_campaign: null, utm_content: null, utm_term: null, fbclid: null, landing_url: null, referrer: null, tracking_consent: false, status: "quoted", admin_memo: null, status_updated_at: null, is_test: false, capi_sent_at: null, notified_at: null } satisfies InquiryRow;
  const csv = toCsv([row]); const [head, line] = csv.split("\r\n");
  assert.ok(head.startsWith("접수일시(KST),상태,이름"));
  assert.ok(line.startsWith("2026-12-13 09:00:00,견적 발송,홍길동,"));
  assert.ok(line.includes("기성품 단체복") && line.includes("반팔·긴팔 티셔츠 / 맨투맨") && line.includes("50~99장") && line.includes("'-안녕하세요") && line.includes("010-1234-5678"));
});

test("구글 시트 행: 머리글과 같은 길이·KST 일시·라벨 변환, 「기존 고객」은 비워서 보냄", async () => {
  const { buildSheetRow, sheetHeaders } = await import("../../src/lib/server/sheet-row.ts");
  const row = { name: "홍길동", company: null, email: null, phone: "010-1111-2222", kakao_id: "gd", instagram: null, production_type: "teamwear", items: ["맨투맨", "단체복·유니폼"], quantity: "50-99", budget: "1m-3m", desired_delivery: null, message: "hi", attachments: [{}], traffic_source: "직접 방문", tracking_consent: false, is_test: true };
  const h = sheetHeaders(); const r = buildSheetRow(row, "id-1", new Date("2026-12-13T00:00:00Z"));
  assert.equal(r.length, h.length);
  const v = (n: string) => r[h.indexOf(n)];
  assert.equal(v("접수일시(KST)"), "2026-12-13 09:00:00"); assert.equal(v("연락처"), "010-1111-2222"); assert.equal(v("제작 방식"), "기성품 단체복");
  assert.equal(v("예상 예산"), "100~300만원"); assert.equal(v("기존 고객"), ""); assert.equal(v("테스트"), "Y"); assert.equal(v("추적 동의"), "N"); assert.equal(v("이메일"), "");
});

test("구글 시트 행: 이전 신청서의 제작 방식도 라벨로 표시", async () => {
  const { buildSheetRow, sheetHeaders } = await import("../../src/lib/server/sheet-row.ts");
  const h = sheetHeaders();
  const r = buildSheetRow({ name: "a", phone: "010-1111-2222", production_type: "original" }, "id-2", new Date("2026-12-13T00:00:00Z"));
  assert.equal(r[h.indexOf("제작 방식")], "오리지널 자체제작");
  const r2 = buildSheetRow({ name: "a", phone: "010-1111-2222", production_type: "enterprise" }, "id-3", new Date("2026-12-13T00:00:00Z"));
  assert.equal(r2[h.indexOf("제작 방식")], "기업 대량 생산·납품");
});
