import { test } from "node:test";
import assert from "node:assert/strict";
import { submitInquiry, type SubmitDeps, type InquiryRow } from "../../src/lib/server/submit.ts";
import { trafficSource, sniffImage, normalizePhone } from "../../src/lib/inquiry.ts";

const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4]);
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const base = () => ({
  submissionKey: "k_" + Math.random().toString(36).slice(2) + "abcdefghij",
  name: "홍길동", phone: "01012345678", email: "", productionType: "original",
  items: ["맨투맨"], quantity: "20-49", budget: "1m-3m", privacyConsent: true, trackingConsent: true,
  attribution: { utm_source: "instagram", utm_medium: "paid", utm_campaign: "kr_launch", utm_content: "hoodie_a", fbclid: "fb.1" },
  fbp: "fb.1.123.456", fbc: "fb.1.123.abc", website: "", elapsedMs: 8000
});

function mockDeps(over: Partial<SubmitDeps> = {}) {
  const rows: InquiryRow[] = []; const files = new Map<string, Uint8Array>(); const saved: string[] = [];
  const deps: SubmitDeps = {
    async findIdByKey(k) { const i = rows.findIndex((r) => r.submission_key === k); return i < 0 ? null : `id-${i}`; },
    async countRecentByIp(h) { return rows.filter((r) => r.ip_hash === h).length; },
    async findRecentByPhone(p) { const i = rows.findIndex((r) => r.phone === p); return i < 0 ? null : `id-${i}`; },
    async upload(p, b) { files.set(p, b); },
    async removeUploads(ps) { ps.forEach((p) => files.delete(p)); },
    async insert(r) { rows.push(r); return { id: `id-${rows.length - 1}` }; },
    afterSave: ({ id }) => saved.push(id),
    now: () => new Date("2026-12-13T03:00:00Z"), ipSalt: "salt",
    ...over
  };
  return { deps, rows, files, saved };
}
const meta = { ip: "203.0.113.5", userAgent: "UA" };

test("정상 전송은 저장되고 afterSave(Lead/CAPI/알림)가 1번 호출된다", async () => {
  const m = mockDeps();
  const r = await submitInquiry(base(), [{ name: "a.jpg", type: "image/jpeg", bytes: JPEG }], meta, m.deps);
  assert.equal(r.status, 200); assert.ok(r.body.ok && r.body.id === "id-0" && !("duplicate" in r.body && r.body.duplicate));
  assert.equal(m.rows.length, 1); assert.deepEqual(m.saved, ["id-0"]);
  const row = m.rows[0];
  assert.equal(row.traffic_source, "메타광고(인스타그램)");
  assert.equal(row.phone, "010-1234-5678"); assert.equal(row.email, null);
  assert.equal(row.utm_content, "hoodie_a"); assert.equal(row.fbclid, "fb.1"); assert.equal(row.fbp, "fb.1.123.456");
  assert.equal(row.privacy_consent, true); assert.equal(row.is_test, false);
  assert.match(String(row.ip_hash), /^[0-9a-f]{32}$/); assert.ok(!JSON.stringify(row).includes("203.0.113.5"), "IP 원문은 저장하지 않음");
  const att = row.attachments as { path: string }[];
  assert.equal(att.length, 1); assert.match(att[0].path, /^2026\/12\/k_.+\/1\.jpg$/); assert.ok(m.files.has(att[0].path));
});

test("추적 미동의 시 fbp/fbc 저장 안 함", async () => {
  const m = mockDeps();
  await submitInquiry({ ...base(), trackingConsent: false }, [], meta, m.deps);
  assert.equal(m.rows[0].fbp, null); assert.equal(m.rows[0].fbc, null);
});

test("필수 항목·동의·전화·이메일 형식 검증", async () => {
  const m = mockDeps();
  for (const bad of [{ name: "" }, { phone: "" }, { phone: "12345" }, { email: "x@" }, { privacyConsent: false }, { productionType: "crowdfunding" }, { budget: "1oku" }]) {
    const r = await submitInquiry({ ...base(), ...bad }, [], meta, m.deps);
    assert.equal(r.status, 400, JSON.stringify(bad));
  }
  assert.equal(m.rows.length, 0); assert.equal(m.saved.length, 0);
});

test("스팸 방지: 숨김 항목·3초 미만은 저장 안 함", async () => {
  const m = mockDeps();
  assert.equal((await submitInquiry({ ...base(), website: "http://spam" }, [], meta, m.deps)).status, 400);
  assert.equal((await submitInquiry({ ...base(), elapsedMs: 900 }, [], meta, m.deps)).status, 400);
  assert.equal(m.rows.length, 0);
});

test("같은 전송 키 재전송은 중복 처리(새 행·Lead 없음)", async () => {
  const m = mockDeps(); const q = base();
  await submitInquiry(q, [], meta, m.deps);
  const r = await submitInquiry(q, [], meta, m.deps);
  assert.equal(r.status, 200); assert.ok(r.body.ok && r.body.duplicate === true && r.body.id === "id-0");
  assert.equal(m.rows.length, 1); assert.equal(m.saved.length, 1);
});

test("같은 전화번호로 10분 안에 재전송하면 중복 처리", async () => {
  const m = mockDeps();
  await submitInquiry(base(), [], meta, m.deps);
  const r = await submitInquiry(base(), [], meta, m.deps);
  assert.ok(r.body.ok && r.body.duplicate); assert.equal(m.rows.length, 1);
});

test("같은 IP에서 10분에 5건 초과 시 429", async () => {
  const m = mockDeps();
  for (let i = 0; i < 5; i++) assert.equal((await submitInquiry({ ...base(), phone: `0101234000${i}` }, [], meta, m.deps)).status, 200);
  assert.equal((await submitInquiry({ ...base(), phone: "01012340009" }, [], meta, m.deps)).status, 429);
});

test("이미지: 형식 위조·장수·용량 거부", async () => {
  const m = mockDeps();
  const fake = new TextEncoder().encode("<?php echo 1; ?>");
  assert.equal((await submitInquiry(base(), [{ name: "x.jpg", type: "image/jpeg", bytes: fake }], meta, m.deps)).status, 400);
  const four = Array.from({ length: 4 }, () => ({ name: "a.png", type: "image/png", bytes: PNG }));
  assert.equal((await submitInquiry(base(), four, meta, m.deps)).status, 400);
  const big = new Uint8Array(4_300_000); big.set(JPEG);
  assert.equal((await submitInquiry(base(), [{ name: "b.jpg", type: "image/jpeg", bytes: big }], meta, m.deps)).status, 413);
  assert.equal(m.rows.length, 0); assert.equal(m.files.size, 0);
});

test("DB 저장 실패 시 500·업로드 이미지 삭제·Lead 없음", async () => {
  const m = mockDeps({ async insert() { throw new Error("db down"); } });
  const r = await submitInquiry(base(), [{ name: "a.png", type: "image/png", bytes: PNG }], meta, m.deps);
  assert.equal(r.status, 500); assert.equal(m.files.size, 0); assert.equal(m.saved.length, 0);
});

test("유일 제약 충돌(23505)은 중복 처리하고 이미지 삭제", async () => {
  const m = mockDeps(); let first = true;
  m.deps.insert = async (row) => { if (first) { first = false; return { duplicate: true }; } return { id: "x" }; };
  m.deps.findIdByKey = async () => null;
  const r = await submitInquiry(base(), [{ name: "a.png", type: "image/png", bytes: PNG }], meta, m.deps);
  assert.ok(r.body.ok && r.body.duplicate); assert.equal(m.files.size, 0); assert.equal(m.saved.length, 0);
});

test("테스트 전송은 is_test=true, test/ 아래 저장", async () => {
  const m = mockDeps();
  await submitInquiry({ ...base(), test: true }, [{ name: "a.png", type: "image/png", bytes: PNG }], meta, m.deps);
  assert.equal(m.rows[0].is_test, true); assert.match((m.rows[0].attachments as { path: string }[])[0].path, /^test\//);
});

test("normalizePhone", () => {
  assert.equal(normalizePhone("01012345678"), "010-1234-5678");
  assert.equal(normalizePhone("+82 10-1234-5678"), "010-1234-5678");
  assert.equal(normalizePhone("070 4708 3015"), "070-4708-3015");
  assert.equal(normalizePhone("02-123-4567"), "02-123-4567");
  assert.equal(normalizePhone("031-123-4567"), "031-123-4567");
  assert.equal(normalizePhone("1234"), null);
  assert.equal(normalizePhone("090-1234-5678x"), "090-1234-5678");
});

test("trafficSource / sniffImage", () => {
  assert.equal(trafficSource({ utm_source: "facebook", utm_medium: "paid" }), "메타광고");
  assert.equal(trafficSource({ fbclid: "x" }), "메타광고");
  assert.equal(trafficSource({ utm_source: "naver", utm_medium: "cpc" }), "네이버광고");
  assert.equal(trafficSource({ referrer: "https://m.search.naver.com/" }), "네이버 검색");
  assert.equal(trafficSource({}), "직접 방문");
  assert.equal(sniffImage(JPEG), "image/jpeg"); assert.equal(sniffImage(PNG), "image/png");
  assert.equal(sniffImage(new TextEncoder().encode("RIFF\0\0\0\0WEBPVP8 ")), "image/webp");
  assert.equal(sniffImage(new TextEncoder().encode("GIF89a")), null);
});

test("상담 유형별 추가 답변은 문의 내용 앞에 붙여 저장한다", async () => {
  const m = mockDeps();
  const r = await submitInquiry({ ...base(), productionType: "enterprise", details: [["계약 형태", "지속 공급 계약"], ["담당 부서·직함", "상품기획팀"]], message: "견적 부탁드립니다" }, [], meta, m.deps);
  assert.equal(r.status, 200);
  assert.equal(m.rows[0].production_type, "enterprise");
  assert.equal(m.rows[0].message, "[상담 세부 정보]\n- 계약 형태: 지속 공급 계약\n- 담당 부서·직함: 상품기획팀\n\n견적 부탁드립니다");
});

test("DB가 새 상담 유형을 아직 모르면(check 위반) 옛 값으로 저장하고 실제 유형은 문의 내용에 남긴다", async () => {
  let calls = 0;
  const m = mockDeps();
  const insert = m.deps.insert;
  m.deps.insert = async (row) => { calls++; if (row.production_type === "reorder") throw Object.assign(new Error("violates check constraint"), { code: "23514" }); return insert(row); };
  const r = await submitInquiry({ ...base(), productionType: "reorder", message: "리오더 문의" }, [], meta, m.deps);
  assert.equal(r.status, 200); assert.equal(calls, 2);
  assert.equal(m.rows[0].production_type, "original");
  assert.match(String(m.rows[0].message), /^\[상담 유형\] 기존 브랜드 생산 및 리오더\n리오더 문의$/);
  assert.deepEqual(m.saved, ["id-0"]);
});

test("새 상담 유형 6가지와 이전 값 모두 받는다", async () => {
  for (const t of ["launch", "reorder", "enterprise", "teamwear", "sample", "etc", "original", "print", "undecided"]) {
    const m = mockDeps();
    const r = await submitInquiry({ ...base(), productionType: t }, [], meta, m.deps);
    assert.equal(r.status, 200, t);
  }
});
