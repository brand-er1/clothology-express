// docs/landing/brander-landing-leads.gs 를 Apps Script 서비스 흉내(mock) 위에서 실행해 보는 테스트.
// 실행: node --test scripts/landing/apps-script.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const SRC = fs.readFileSync(path.join(here, "../../docs/landing/brander-landing-leads.gs"), "utf8");

function makeSheet(title, rows = []) {
  const s = { title, rows: rows.map((r) => r.slice()), maxRows: 1000, formats: {}, tab: null, frozen: 0 };
  const range = (r, c, nr = 1, nc = 1) => {
    if (r + nr - 1 > s.maxRows) throw new Error("range beyond max rows");
    const api = {
      getValues: () => Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => (s.rows[r - 1 + i] || [])[c - 1 + j] ?? "")),
      setValues: (vals) => { vals.forEach((row, i) => { const t = (s.rows[r - 1 + i] = s.rows[r - 1 + i] || []); row.forEach((v, j) => { t[c - 1 + j] = v; }); }); return api; },
      setNumberFormat: (f) => { for (let i = 0; i < nr; i++) s.formats[r + i] = f; return api; },
      setFontWeight: () => api, setBackground: () => api, setFontColor: () => api, setDataValidation: () => api
    };
    return api;
  };
  const sheet = {
    _s: s,
    getName: () => title,
    getLastRow: () => s.rows.length,
    getLastColumn: () => Math.max(0, ...s.rows.map((r) => r.length)),
    getMaxRows: () => s.maxRows,
    insertRowsAfter: (_, n) => { s.maxRows += n; },
    getRange: (a, b, c, d) => (typeof a === "string" ? range(1, 1) : range(a, b, c, d)),
    setFrozenRows: (n) => { s.frozen = n; }, setTabColor: (c) => { s.tab = c; }
  };
  return sheet;
}

function makeEnv({ legacy = {} } = {}) {
  const sheets = Object.entries(legacy).map(([t, rows]) => makeSheet(t, rows));
  const ss = {
    getSheetByName: (n) => sheets.find((x) => x.getName() === n) || null,
    insertSheet: (n) => { const sh = makeSheet(n); sheets.push(sh); return sh; },
    getSheets: () => sheets
  };
  const cache = new Map(), files = [];
  const ctx = {
    console,
    SpreadsheetApp: { openById: () => ss, flush: () => {}, newDataValidation: () => { const b = { requireValueInList: () => b, setAllowInvalid: () => b, build: () => ({}) }; return b; } },
    CacheService: { getScriptCache: () => ({ get: (k) => cache.get(k) ?? null, put: (k, v) => cache.set(k, v) }) },
    LockService: { getScriptLock: () => ({ waitLock: () => {}, releaseLock: () => {} }) },
    Utilities: {
      formatDate: (d, tz, f) => {
        const k = new Date(d.getTime() + 9 * 3600e3), p = (n) => String(n).padStart(2, "0");
        const Y = k.getUTCFullYear(), M = p(k.getUTCMonth() + 1), D = p(k.getUTCDate()), h = p(k.getUTCHours()), m = p(k.getUTCMinutes()), s = p(k.getUTCSeconds());
        return f.replace("yyyy", Y).replace("MM", M).replace("dd", D).replace("HH", h).replace("mm", m).replace("ss", s);
      },
      base64Decode: (b) => Array.from(Buffer.from(b, "base64")),
      newBlob: (bytes, type, name) => ({ bytes, type, name })
    },
    DriveApp: {
      getFoldersByName: () => ({ hasNext: () => true, next: () => ({ createFile: (blob) => { files.push(blob); return { getUrl: () => "https://drive.google.com/file/d/F" + files.length }; } }) }),
      createFolder: () => ({})
    },
    ContentService: { createTextOutput: (t) => ({ t, setMimeType() { return this; } }), MimeType: { JSON: "json" } }
  };
  vm.createContext(ctx);
  vm.runInContext(SRC, ctx);
  const post = (body) => JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify(body) } }).t);
  return { ctx, ss, post, cache, files, sheet: (n) => ss.getSheetByName(n) };
}

const base = (o = {}) => ({
  submissionKey: "k-" + Math.random().toString(36).slice(2, 12), name: "테스트 브랜드", phone: "01012345678", email: "Test@Example.com",
  items: ["맨투맨", "후드티·후드집업"], qty: "50~99장", privacy: true, type: "기존 의류 쇼핑몰", budget: "300~500만원", when: "1~2개월",
  design: "디자인 시안 있음", message: "=HYPERLINK(\"x\")", images: [], marketing: false, consentVersion: "2026-12-12",
  channel: "메타광고", utm: { source: "meta", medium: "paid", campaign: "c1", content: "a1", term: "" }, fbclid: "fb1", gclid: "",
  referrer: "", landingUrl: "https://x/landing/?utm_source=meta", test: false, website: "", elapsedMs: 9000, ...o
});

const LEGACY = {
  "7~12월 최종": [["id", "created_time", "full_name", "phone_number"], ["l:1", "2026-07-02", "기존", "p:+821099998888"]],
  "브랜더 고객": [["l:9", "2026-04-13", "x", "p:+821077776666"], ["", "created_time", "full_name", "phone_number"]]
};

test("정상 접수: 새 탭에 머리글과 한 행을 쓰고 기존 탭은 그대로 둔다", () => {
  const env = makeEnv({ legacy: LEGACY });
  const before = JSON.stringify(env.sheet("7~12월 최종")._s.rows);
  const out = env.post(base());
  assert.equal(out.ok, true);
  const sh = env.sheet("랜딩페이지 상담신청");
  assert.ok(sh, "랜딩 탭 생성");
  const [head, row] = sh._s.rows;
  const H = (n) => row[head.indexOf(n)];
  assert.equal(head[0], "접수 일시");
  assert.equal(H("연락처"), "010-1234-5678");
  assert.equal(H("이메일"), "test@example.com");
  assert.equal(H("제작 품목"), "맨투맨, 후드티·후드집업");
  assert.equal(H("상담 진행 상태"), "신규");
  assert.equal(H("개인정보 동의"), "동의");
  assert.equal(H("마케팅 수신 동의"), "미동의");
  assert.equal(H("utm_source"), "meta");
  assert.equal(H("문의 내용").startsWith("'="), true, "수식 주입 차단");
  assert.equal(H("중복 고객"), "");
  assert.equal(sh._s.formats[2], "@", "행을 텍스트 서식으로 저장");
  assert.equal(JSON.stringify(env.sheet("7~12월 최종")._s.rows), before, "기존 탭 변경 없음");
  assert.equal(env.sheet("랜딩페이지 테스트"), null);
});

test("같은 접수 ID 재전송 · 10분 안 같은 번호 재제출은 새 행을 만들지 않는다", () => {
  const env = makeEnv();
  const b = base();
  assert.equal(env.post(b).ok, true);
  const again = env.post(b);
  assert.deepEqual([again.ok, again.duplicate], [true, true]);
  const other = env.post(base({ submissionKey: "k-second-0001" }));
  assert.deepEqual([other.ok, other.duplicate], [true, true]);
  assert.equal(env.sheet("랜딩페이지 상담신청")._s.rows.length, 2);
});

test("이전 신청 · 기존 잠재고객 탭과 연락처가 같으면 '중복 고객'에 표시하고 행은 추가한다", () => {
  const env = makeEnv({ legacy: LEGACY });
  const sh = () => env.sheet("랜딩페이지 상담신청");
  env.post(base({ phone: "01099998888", email: "" }));
  const head = sh()._s.rows[0], col = head.indexOf("중복 고객");
  assert.equal(sh()._s.rows[1][col], "기존 잠재고객(7~12월 최종)");
  // 하루 전 신청 흉내: 첫 행 시간을 과거로
  sh()._s.rows[1][0] = "2026-01-01 10:00:00";
  const out = env.post(base({ phone: "01099998888", email: "", submissionKey: "k-again-0002" }));
  assert.equal(out.ok, true); assert.equal(out.returning, true);
  assert.match(sh()._s.rows[2][col], /^랜딩 재신청 1회\(최초 2026-01-01\) \/ 기존 잠재고객\(7~12월 최종\)$/);
  // 이메일만 같은 경우
  env.post(base({ phone: "01055554444", email: "", submissionKey: "k-mail-00001" }));
  sh()._s.rows[3][0] = "2026-01-02 10:00:00";
  sh()._s.rows[3][head.indexOf("이메일")] = "same@ex.com";
  env.post(base({ phone: "01033332222", email: "SAME@ex.com", submissionKey: "k-mail-00002" }));
  assert.match(sh()._s.rows[4][col], /^랜딩 재신청 1회/);
  // 두 번째 형식(브랜더 고객 탭: 머리글이 2행)
  env.post(base({ phone: "01077776666", email: "", submissionKey: "k-legacy-0003" }));
  assert.equal(sh()._s.rows[5][col], "기존 잠재고객(브랜더 고객)");
});

test("서버 검증: 필수값 · 선택지 · 동의 · 스팸", () => {
  const env = makeEnv();
  const bad = (o, re) => { const r = env.post(base(o)); assert.equal(r.ok, false, JSON.stringify(o)); assert.match(r.error, re); };
  bad({ name: "a" }, /고객명/);
  bad({ phone: "0212345678" }, /휴대폰/);
  bad({ email: "nope" }, /이메일/);
  bad({ items: [] }, /품목/);
  bad({ items: ["가방"] }, /품목/);
  bad({ qty: "1000장" }, /수량/);
  bad({ budget: "공짜" }, /선택 항목/);
  bad({ privacy: false }, /개인정보/);
  bad({ website: "http://spam" }, /접수할 수 없는/);
  bad({ elapsedMs: 500 }, /잠시 후/);
  bad({ submissionKey: "<x>" }, /새로고침/);
  assert.equal(env.sheet("랜딩페이지 상담신청")?._s.rows.length ?? 0, 0);
  // 선택 항목은 비워도 된다
  assert.equal(env.post(base({ email: "", type: "", budget: "", when: "", design: "" })).ok, true);
});

test("테스트 모드는 테스트 탭에 저장하고 기존 고객 탭은 확인하지 않는다", () => {
  const env = makeEnv({ legacy: LEGACY });
  assert.equal(env.post(base({ test: true, phone: "01099998888" })).ok, true);
  assert.equal(env.sheet("랜딩페이지 상담신청"), null);
  const t = env.sheet("랜딩페이지 테스트")._s.rows;
  assert.equal(t.length, 2);
  assert.equal(t[1][t[0].indexOf("중복 고객")], "");
});

test("첨부 이미지: 허용 형식 · 최대 3장만 드라이브에 저장하고 링크를 남긴다", () => {
  const env = makeEnv();
  const img = { name: "a.jpg", type: "image/jpeg", data: Buffer.from("fakejpeg").toString("base64") };
  const out = env.post(base({ images: [img, img, { ...img, type: "application/pdf" }, img, img] }));
  assert.equal(out.ok, true);
  // 앞의 3개(jpg, jpg, pdf)만 검사 대상 → pdf 는 거절, jpg 2장 저장
  assert.equal(env.files.length, 2);
  const [head, row] = env.sheet("랜딩페이지 상담신청")._s.rows;
  assert.deepEqual(row[head.indexOf("첨부파일")].split("\n"), ["https://drive.google.com/file/d/F1", "https://drive.google.com/file/d/F2"]);
  assert.ok(env.files.every((f) => f.type === "image/jpeg" && /_5678_\d\.jpg$/.test(f.name)));
});

test("하루 같은 번호 접수 한도와 행 1000개 이후에도 저장", () => {
  const env = makeEnv();
  env.post(base());
  const sh = env.sheet("랜딩페이지 상담신청");
  for (let i = sh._s.rows.length; i < 1000; i++) sh._s.rows.push(["2026-01-01 00:00:00", "x", "010-0000-0000"]);
  const out = env.post(base({ phone: "01011112222", submissionKey: "k-row-1001x" }));
  assert.equal(out.ok, true);
  assert.equal(sh._s.rows.length, 1001);
  assert.equal(sh._s.rows[1000][2], "010-1111-2222");
  for (let i = 0; i < 4; i++) { sh._s.rows.forEach((r) => { if (r[2] === "010-1111-2222") r[0] = "2026-01-01 00:00:00"; }); env.post(base({ phone: "01011112222", submissionKey: "k-lim-" + i + "xxxx" })); }
  const limited = env.post(base({ phone: "01011112222", submissionKey: "k-lim-9xxxx" }));
  assert.equal(limited.ok, false); assert.match(limited.error, /많습니다/);
});
