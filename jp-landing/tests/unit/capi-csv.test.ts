import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { buildLeadEvent } from "../../src/lib/server/capi-event.ts";
import { toCsv, csvCell, type InquiryRow } from "../../src/lib/admin-csv.ts";

const sha = (s: string) => createHash("sha256").update(s).digest("hex");

test("CAPI Lead: event_id はブラウザ Pixel と同じ送信キー、メール・電話はハッシュ化(日本の番号は81形式)", () => {
  const e = buildLeadEvent({ eventId: "key_1234567890abcdef", email: " Hanako@Example.JP ", phone: "090-1234-5678", fbp: "fb.1.1.1", fbc: "fb.1.1.c", ip: "203.0.113.5", userAgent: "UA", url: "https://jp.example/", contentName: "オリジナルアパレル制作", nowSec: 1 });
  assert.equal(e.event_name, "Lead"); assert.equal(e.event_id, "key_1234567890abcdef"); assert.equal(e.action_source, "website");
  assert.deepEqual(e.user_data.em, [sha("hanako@example.jp")]);
  assert.deepEqual(e.user_data.ph, [sha("819012345678")]);
  assert.deepEqual(e.user_data.country, [sha("jp")]);
  assert.equal(e.user_data.fbp, "fb.1.1.1"); assert.equal(e.user_data.fbc, "fb.1.1.c");
  assert.ok(!JSON.stringify(e).includes("Hanako") && !JSON.stringify(e).includes("1234-5678"), "平文の個人情報を含まない");
});

test("CSV: 数式インジェクション対策とエスケープ", () => {
  assert.equal(csvCell("=HYPERLINK(1)"), "'=HYPERLINK(1)");
  assert.equal(csvCell("+81 90"), "'+81 90");
  assert.equal(csvCell('a,"b"\nc'), '"a,""b""\nc"');
  const row = { id: "u1", created_at: "2026-12-13T00:00:00Z", name: "山田", company: null, email: "a@b.jp", phone: null, line_id: null, instagram: null, production_type: "teamwear", items: ["Tシャツ", "パーカー"], quantity: "50-99", budget: "undecided", desired_delivery: null, message: "-こんにちは", attachments: [], traffic_source: "直接", utm_source: null, utm_medium: null, utm_campaign: null, utm_content: null, utm_term: null, fbclid: null, landing_url: null, referrer: null, tracking_consent: false, status: "quoted", admin_memo: null, status_updated_at: null, is_test: false, capi_sent_at: null, notified_at: null } satisfies InquiryRow;
  const csv = toCsv([row]); const [head, line] = csv.split("\r\n");
  assert.ok(head.startsWith("접수일시(KST),상태,이름"));
  assert.ok(line.startsWith("2026-12-13 09:00:00,견적 발송,山田,"));
  assert.ok(line.includes("단체복·유니폼") && line.includes("Tシャツ / パーカー") && line.includes("50〜99着") && line.includes("'-こんにちは"));
});
