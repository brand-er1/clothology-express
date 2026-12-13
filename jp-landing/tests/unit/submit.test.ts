import { test } from "node:test";
import assert from "node:assert/strict";
import { submitInquiry, type SubmitDeps, type InquiryRow } from "../../src/lib/server/submit.ts";
import { trafficSource, sniffImage } from "../../src/lib/inquiry.ts";

const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4]);
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const base = () => ({
  submissionKey: "k_" + Math.random().toString(36).slice(2) + "abcdefghij",
  name: "山田 花子", email: "hanako@example.jp", productionType: "original",
  items: ["パーカー"], quantity: "20-49", budget: "100k-300k", privacyConsent: true, trackingConsent: true,
  attribution: { utm_source: "instagram", utm_medium: "paid", utm_campaign: "jp_launch", utm_content: "hoodie_a", fbclid: "fb.1" },
  fbp: "fb.1.123.456", fbc: "fb.1.123.abc", website: "", elapsedMs: 8000
});

function mockDeps(over: Partial<SubmitDeps> = {}) {
  const rows: InquiryRow[] = []; const files = new Map<string, Uint8Array>(); const saved: string[] = [];
  const deps: SubmitDeps = {
    async findIdByKey(k) { const i = rows.findIndex((r) => r.submission_key === k); return i < 0 ? null : `id-${i}`; },
    async countRecentByIp(h) { return rows.filter((r) => r.ip_hash === h).length; },
    async findRecentByEmail(e) { const i = rows.findIndex((r) => r.email === e); return i < 0 ? null : `id-${i}`; },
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

test("正常な送信は保存され、afterSave(Lead/CAPI/通知)が1回呼ばれる", async () => {
  const m = mockDeps();
  const r = await submitInquiry(base(), [{ name: "a.jpg", type: "image/jpeg", bytes: JPEG }], meta, m.deps);
  assert.equal(r.status, 200); assert.ok(r.body.ok && r.body.id === "id-0" && !("duplicate" in r.body && r.body.duplicate));
  assert.equal(m.rows.length, 1); assert.deepEqual(m.saved, ["id-0"]);
  const row = m.rows[0];
  assert.equal(row.traffic_source, "Meta広告(Instagram)");
  assert.equal(row.utm_content, "hoodie_a"); assert.equal(row.fbclid, "fb.1"); assert.equal(row.fbp, "fb.1.123.456");
  assert.equal(row.privacy_consent, true); assert.equal(row.is_test, false);
  assert.match(String(row.ip_hash), /^[0-9a-f]{32}$/); assert.ok(!JSON.stringify(row).includes("203.0.113.5"), "IP はそのまま保存しない");
  const att = row.attachments as { path: string }[];
  assert.equal(att.length, 1); assert.match(att[0].path, /^2026\/12\/k_.+\/1\.jpg$/); assert.ok(m.files.has(att[0].path));
});

test("追跡に同意していない場合 fbp/fbc は保存しない", async () => {
  const m = mockDeps();
  await submitInquiry({ ...base(), trackingConsent: false }, [], meta, m.deps);
  assert.equal(m.rows[0].fbp, null); assert.equal(m.rows[0].fbc, null);
});

test("必須項目・同意・メール形式の検証", async () => {
  const m = mockDeps();
  for (const bad of [{ name: "" }, { email: "x@" }, { privacyConsent: false }, { productionType: "crowdfunding" }, { budget: "1oku" }]) {
    const r = await submitInquiry({ ...base(), ...bad }, [], meta, m.deps);
    assert.equal(r.status, 400, JSON.stringify(bad));
  }
  assert.equal(m.rows.length, 0); assert.equal(m.saved.length, 0);
});

test("スパム対策: ハニーポット・3秒未満は保存しない", async () => {
  const m = mockDeps();
  assert.equal((await submitInquiry({ ...base(), website: "http://spam" }, [], meta, m.deps)).status, 400);
  assert.equal((await submitInquiry({ ...base(), elapsedMs: 900 }, [], meta, m.deps)).status, 400);
  assert.equal(m.rows.length, 0);
});

test("同じ送信キーの再送は重複扱い(新しい行・Lead なし)", async () => {
  const m = mockDeps(); const q = base();
  await submitInquiry(q, [], meta, m.deps);
  const r = await submitInquiry(q, [], meta, m.deps);
  assert.equal(r.status, 200); assert.ok(r.body.ok && r.body.duplicate === true && r.body.id === "id-0");
  assert.equal(m.rows.length, 1); assert.equal(m.saved.length, 1);
});

test("同じメールで10分以内の再送信は重複扱い", async () => {
  const m = mockDeps();
  await submitInquiry(base(), [], meta, m.deps);
  const r = await submitInquiry(base(), [], meta, m.deps);
  assert.ok(r.body.ok && r.body.duplicate); assert.equal(m.rows.length, 1);
});

test("同一IPから10分に5件を超えると 429", async () => {
  const m = mockDeps();
  for (let i = 0; i < 5; i++) assert.equal((await submitInquiry({ ...base(), email: `u${i}@example.jp` }, [], meta, m.deps)).status, 200);
  assert.equal((await submitInquiry({ ...base(), email: "u9@example.jp" }, [], meta, m.deps)).status, 429);
});

test("画像: 形式偽装・枚数・サイズを拒否", async () => {
  const m = mockDeps();
  const fake = new TextEncoder().encode("<?php echo 1; ?>");
  assert.equal((await submitInquiry(base(), [{ name: "x.jpg", type: "image/jpeg", bytes: fake }], meta, m.deps)).status, 400);
  const four = Array.from({ length: 4 }, () => ({ name: "a.png", type: "image/png", bytes: PNG }));
  assert.equal((await submitInquiry(base(), four, meta, m.deps)).status, 400);
  const big = new Uint8Array(4_300_000); big.set(JPEG);
  assert.equal((await submitInquiry(base(), [{ name: "b.jpg", type: "image/jpeg", bytes: big }], meta, m.deps)).status, 413);
  assert.equal(m.rows.length, 0); assert.equal(m.files.size, 0);
});

test("DB 保存に失敗したら 500・アップロード済み画像を削除・Lead は発生しない", async () => {
  const m = mockDeps({ async insert() { throw new Error("db down"); } });
  const r = await submitInquiry(base(), [{ name: "a.png", type: "image/png", bytes: PNG }], meta, m.deps);
  assert.equal(r.status, 500); assert.equal(m.files.size, 0); assert.equal(m.saved.length, 0);
});

test("ユニーク制約の競合(23505)は重複として扱い、画像を削除", async () => {
  const m = mockDeps(); let first = true;
  m.deps.insert = async (row) => { if (first) { first = false; return { duplicate: true }; } return { id: "x" }; };
  m.deps.findIdByKey = async () => null;
  const r = await submitInquiry(base(), [{ name: "a.png", type: "image/png", bytes: PNG }], meta, m.deps);
  assert.ok(r.body.ok && r.body.duplicate); assert.equal(m.files.size, 0); assert.equal(m.saved.length, 0);
});

test("テスト送信は is_test=true、test/ 配下に保存、IP 制限の対象外", async () => {
  const m = mockDeps();
  await submitInquiry({ ...base(), test: true }, [{ name: "a.png", type: "image/png", bytes: PNG }], meta, m.deps);
  assert.equal(m.rows[0].is_test, true); assert.match((m.rows[0].attachments as { path: string }[])[0].path, /^test\//);
});

test("trafficSource / sniffImage", () => {
  assert.equal(trafficSource({ utm_source: "facebook", utm_medium: "paid" }), "Meta広告");
  assert.equal(trafficSource({ fbclid: "x" }), "Meta広告");
  assert.equal(trafficSource({ referrer: "https://www.google.co.jp/" }), "Google検索");
  assert.equal(trafficSource({}), "直接");
  assert.equal(sniffImage(JPEG), "image/jpeg"); assert.equal(sniffImage(PNG), "image/png");
  assert.equal(sniffImage(new TextEncoder().encode("RIFF\0\0\0\0WEBPVP8 ")), "image/webp");
  assert.equal(sniffImage(new TextEncoder().encode("GIF89a")), null);
});
