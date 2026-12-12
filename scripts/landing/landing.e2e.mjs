// 랜딩페이지 브라우저 테스트 (Playwright).
// - public/ 을 로컬 서버로 띄우고, 신청서 전송은 docs/landing/brander-landing-leads.gs 를 mock 위에서 실행해 응답한다.
// - Meta 픽셀 · gtag 는 가짜 스크립트로 바꿔 호출 내역을 기록한다(실제 광고 계정으로는 아무것도 보내지 않음).
// 실행: node scripts/landing/landing.e2e.mjs [스크린샷 폴더]
import { createRequire } from "node:module";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";

const { chromium, devices } = createRequire(import.meta.url)("playwright");
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const shots = process.argv[2] || "";
const FONT_DIR = process.env.PRETENDARD_DIR || "";   // 선택: pretendard npm 패키지 dist/web/variable 경로(스크린샷 글꼴용)
const ENDPOINT = "https://script.google.com/macros/s/TEST/exec";

/* ---------- 정적 서버 ---------- */
const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".css": "text/css" };
const server = http.createServer((req, res) => {
  const p = path.join(root, "public", decodeURIComponent(req.url.split("?")[0]).replace(/\/$/, "/index.html"));
  if (!p.startsWith(path.join(root, "public")) || !fs.existsSync(p)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "content-type": types[path.extname(p)] || "application/octet-stream" });
  fs.createReadStream(p).pipe(res);
}).listen(0);
const base = `http://localhost:${server.address().port}/landing/`;

/* ---------- Apps Script mock (테스트 파일과 같은 방식) ---------- */
const gsSource = fs.readFileSync(path.join(root, "docs/landing/brander-landing-leads.gs"), "utf8");
function makeBackend() {
  const sheets = [], cache = new Map(), files = [];
  const mk = (title) => {
    const s = { title, rows: [], maxRows: 1000 };
    const range = (r, c, nr = 1, nc = 1) => ({
      getValues: () => Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => (s.rows[r - 1 + i] || [])[c - 1 + j] ?? "")),
      setValues(v) { v.forEach((row, i) => { const t = (s.rows[r - 1 + i] = s.rows[r - 1 + i] || []); row.forEach((x, j) => { t[c - 1 + j] = x; }); }); return this; },
      setNumberFormat() { return this; }, setFontWeight() { return this; }, setBackground() { return this; }, setFontColor() { return this; }, setDataValidation() { return this; }
    });
    return { s, getName: () => title, getLastRow: () => s.rows.length, getLastColumn: () => 30, getMaxRows: () => s.maxRows, insertRowsAfter: (_, n) => { s.maxRows += n; }, getRange: (a, b, c, d) => range(a, b, c, d), setFrozenRows() {}, setTabColor() {} };
  };
  const ss = { getSheetByName: (n) => sheets.find((x) => x.getName() === n) || null, insertSheet: (n) => { const x = mk(n); sheets.push(x); return x; }, getSheets: () => sheets };
  const ctx = {
    console,
    SpreadsheetApp: { openById: () => ss, flush() {}, newDataValidation: () => { const b = { requireValueInList: () => b, setAllowInvalid: () => b, build: () => ({}) }; return b; } },
    CacheService: { getScriptCache: () => ({ get: (k) => cache.get(k) ?? null, put: (k, v) => cache.set(k, v) }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    Utilities: { formatDate: (d, tz, f) => { const k = new Date(d.getTime() + 9 * 3600e3).toISOString(); return f.replace("yyyy", k.slice(0, 4)).replace("MM", k.slice(5, 7)).replace("dd", k.slice(8, 10)).replace("HH", k.slice(11, 13)).replace("mm", k.slice(14, 16)).replace("ss", k.slice(17, 19)); }, base64Decode: (b) => Array.from(Buffer.from(b, "base64")), newBlob: (bytes, type, name) => ({ bytes, type, name }) },
    DriveApp: { getFoldersByName: () => ({ hasNext: () => true, next: () => ({ createFile: (b) => { files.push(b); return { getUrl: () => "https://drive.google.com/file/d/F" + files.length }; } }) }), createFolder: () => ({}) },
    ContentService: { createTextOutput: (t) => ({ t, setMimeType() { return this; } }), MimeType: { JSON: "json" } }
  };
  vm.createContext(ctx); vm.runInContext(gsSource, ctx);
  return { post: (body) => ctx.doPost({ postData: { contents: body } }).t, rows: (n) => (ss.getSheetByName(n) || { s: { rows: [] } }).s.rows, files };
}

const PIXEL_STUB = `window.__fb=[];window.fbq=window.fbq||function(){};(function(){var q=(window.fbq.queue||[]);var f=function(){window.__fb.push(Array.from(arguments));};f.queue=[];f.loaded=true;f.callMethod=null;window.fbq=f;window._fbq=f;q.forEach(function(a){window.__fb.push(Array.from(a));});})();`;
const CONFIG = (extra = "") => `window.BRANDER_LANDING_OVERRIDE=1;` + fs.readFileSync(path.join(root, "public/landing/config.js"), "utf8")
  .replace('endpoint: ""', `endpoint: "${ENDPOINT}"`).replace('metaPixelId: ""', 'metaPixelId: "111122223333444"')
  .replace('ga4Id: ""', 'ga4Id: "G-TEST1234"').replace('googleAdsId: ""', 'googleAdsId: "AW-123456789"').replace('googleAdsLeadLabel: ""', 'googleAdsLeadLabel: "LeadLabel"') + extra;

const results = [];
const check = async (name, fn) => {
  try { await fn(); results.push(["PASS", name]); console.log("PASS", name); }
  catch (e) { results.push(["FAIL", name, e.message]); console.log("FAIL", name, "\n   ", e.message.split("\n").slice(0, 6).join("\n    ")); }
};

async function setup(browser, { mobile = false, backend, failNext = 0, config } = {}) {
  const context = await browser.newContext(mobile ? { ...devices["iPhone 13"] } : { viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  const log = { errors: [], posts: [], gtag: [] };
  page.on("pageerror", (e) => log.errors.push(String(e)));
  page.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) log.errors.push(m.text()); });
  await page.route("**/config.js", (r) => r.fulfill({ contentType: "text/javascript", body: config || CONFIG() }));
  await page.route("https://connect.facebook.net/**", (r) => r.fulfill({ contentType: "text/javascript", body: PIXEL_STUB }));
  await page.route("https://www.googletagmanager.com/**", (r) => r.fulfill({ contentType: "text/javascript", body: "window.__gtagLoaded=true;" }));
  await page.route("https://cdn.jsdelivr.net/**", (r) => {
    if (!FONT_DIR) return r.fulfill({ contentType: "text/css", body: "" });
    const u = new URL(r.request().url()), f = path.join(FONT_DIR, u.pathname.endsWith(".css") ? "pretendardvariable-dynamic-subset.css" : "woff2-dynamic-subset/" + path.basename(u.pathname));
    return fs.existsSync(f) ? r.fulfill({ path: f, contentType: f.endsWith(".css") ? "text/css" : "font/woff2" }) : r.fulfill({ status: 404 });
  });
  let fails = failNext;
  await page.route(ENDPOINT, async (r) => {
    const body = r.request().postData();
    log.posts.push(JSON.parse(body));
    if (fails > 0) { fails--; return r.fulfill({ status: 500, body: "error" }); }
    return r.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: backend.post(body) });
  });
  await context.route("https://open.kakao.com/**", (r) => r.fulfill({ contentType: "text/html", body: "<title>kakao</title>kakao" }));
  return { context, page, log };
}
const loadAll = (page) => page.evaluate(async () => { document.querySelectorAll("img[loading=lazy]").forEach((i) => { i.loading = "eager"; }); await Promise.all(Array.from(document.images).map((i) => i.decode().catch(() => {}))); });
const fb = (page) => page.evaluate(() => window.__fb || []);
const dl = (page) => page.evaluate(() => (window.dataLayer || []).map((a) => Array.from(a)));
const events = (page) => page.evaluate(() => window.__brEvents.map((e) => e.name));

async function fillRequired(page, { phone = "010-1234-5678" } = {}) {
  await page.fill("#name", "테스트 브랜드");
  await page.fill("#phone", phone.replace(/-/g, ""));
  await page.click('#itemList label:has-text("맨투맨")');
  await page.click('#qtyList label:has-text("50~99장")');
  await page.check("#privacy");
}

const browser = await chromium.launch();
try {
  /* ===== 1. 데스크톱 ===== */
  const backend = makeBackend();
  const { context, page, log } = await setup(browser, { backend });
  await page.goto(base + "?utm_source=meta&utm_medium=paid&utm_campaign=winter_test&utm_content=ad_a&fbclid=FB123", { waitUntil: "networkidle" });

  await check("데스크톱: 11개 섹션과 헤더 노출, 가로 스크롤 없음, 콘솔 오류 없음", async () => {
    for (const id of ["problem", "service", "own", "process", "network", "items", "portfolio", "apply", "faq"]) assert.ok(await page.isVisible("#" + id), id);
    assert.equal(await page.isVisible("#results"), false, "검증 전 성과는 숨김");
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    assert.equal(await page.locator(".item").count(), 10);
    assert.equal(await page.locator(".svc").count(), 8);
    assert.equal(await page.locator(".steps li").count(), 6);
    assert.equal(await page.locator(".faq details").count(), 9);
    assert.deepEqual(log.errors, []);
  });
  await check("이미지: 깨진 이미지 없음(지연 로딩 포함 전체 스크롤)", async () => {
    await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 40)); } scrollTo(0, 0); });
    await page.waitForTimeout(500);
    const broken = await page.evaluate(() => Array.from(document.images).filter((i) => i.complete && i.naturalWidth === 0).map((i) => i.src));
    assert.deepEqual(broken, []);
  });
  if (shots) { await loadAll(page); await page.screenshot({ path: path.join(shots, "desktop-full.png"), fullPage: true }); }

  await check("픽셀/GA4/Ads: 페이지 방문 이벤트와 설정 호출", async () => {
    const f = await fb(page);
    assert.ok(f.some((a) => a[0] === "init" && a[1] === "111122223333444"));
    assert.ok(f.some((a) => a[0] === "track" && a[1] === "PageView"));
    const d = await dl(page);
    assert.ok(d.some((a) => a[0] === "config" && a[1] === "G-TEST1234"));
    assert.ok(d.some((a) => a[0] === "config" && a[1] === "AW-123456789"));
  });
  await check("FAQ 아코디언 열고 닫기", async () => {
    const q = page.locator(".faq details").first();
    await q.locator("summary").click(); assert.equal(await q.evaluate((d) => d.open), true);
    await q.locator("summary").click(); assert.equal(await q.evaluate((d) => d.open), false);
  });
  await check("포트폴리오: 8개 + 더 보기(19), 완성 제품 12개, 샘플 탭은 '준비 중' 안내(가짜 사례 없음)", async () => {
    assert.equal(await page.locator("#pfList .work").count(), 8);
    await page.click("[data-pfmore]"); assert.equal(await page.locator("#pfList .work").count(), 19);
    await page.click('[data-pf="product"]'); assert.equal(await page.locator("#pfList .work").count(), 8);
    await page.click("[data-pfmore]"); assert.equal(await page.locator("#pfList .work").count(), 12);
    await page.click('[data-pf="sample"]'); assert.equal(await page.locator("#pfList .work").count(), 0); assert.ok(await page.isVisible("#pfList .empty"));
    await page.click('[data-pf="all"]');
  });
  await check("품목 카드 클릭 → 상담 양식 품목 자동 선택 + consult_click", async () => {
    await page.click('[data-item="후드티·후드집업"]');
    await page.waitForTimeout(900);
    assert.equal(await page.isChecked('input[name="items"][value="후드티·후드집업"]'), true);
    assert.equal(await page.getAttribute('[data-item="후드티·후드집업"]', "aria-pressed"), "true");
    assert.ok(await page.evaluate(() => document.querySelector("#apply").getBoundingClientRect().top < 200));
    const f = await fb(page); assert.ok(f.some((a) => a[1] === "ConsultClick" && a[2].item === "후드티·후드집업"));
  });
  await check("쇼핑몰 자체제작 CTA → 고객 유형 '기존 의류 쇼핑몰' 자동 선택", async () => {
    await page.click('[data-cta="own_shop"]'); await page.waitForTimeout(300);
    assert.equal(await page.isChecked('input[name="type"][value="기존 의류 쇼핑몰"]'), true);
  });
  await check("빈 양식 제출 → 필수 항목 오류 표시, 전송 안 함", async () => {
    await page.uncheck('input[name="items"][value="후드티·후드집업"]');
    await page.click("#submit");
    for (const id of ["g-name", "g-phone", "g-items", "g-qty", "g-privacy"]) assert.ok(await page.locator("#" + id).evaluate((e) => e.classList.contains("bad")), id);
    assert.equal(log.posts.length, 0);
    const ev = await events(page); assert.ok(ev.includes("lead_form_start"));
    const f = await fb(page); assert.ok(f.some((a) => a[1] === "FormStart"));
  });
  await check("연락처 자동 하이픈 · 잘못된 이메일 오류", async () => {
    await page.fill("#phone", ""); await page.type("#phone", "01012345678");
    assert.equal(await page.inputValue("#phone"), "010-1234-5678");
    await page.fill("#email", "wrong@"); await fillRequired(page); await page.click("#submit");
    assert.ok(await page.locator("#g-email").evaluate((e) => e.classList.contains("bad")));
    await page.fill("#email", "Client@Example.com");
  });
  await check("이미지 첨부: 3장 제한 · 미리보기 · 삭제", async () => {
    const png = fs.readFileSync(path.join(root, "public/landing/img/logo.png"));
    const buf = (n) => ({ name: n, mimeType: "image/png", buffer: png });
    await page.setInputFiles("#files", [buf("a.png"), buf("b.png"), buf("c.png"), buf("d.png")]);
    await page.waitForFunction(() => document.querySelectorAll("#thumbs figure").length === 3);
    assert.match(await page.textContent("#fileInfo"), /3장 첨부됨.*최대 3장까지만/);
    await page.click('[data-rm="2"]');
    assert.equal(await page.locator("#thumbs figure").count(), 2);
  });
  await check("상담 신청 성공 → 접수 완료 화면, 시트 행 저장, Lead/generate_lead/Ads 전환 1회", async () => {
    await page.click('#budgetList label:has-text("300~500만원")');
    await page.click('#whenList label:has-text("1~2개월")');
    await page.fill("#message", "후드 50장, 오버핏 원해요");
    await page.check("#marketing");
    await page.waitForTimeout(3100);
    await page.click("#submit");
    await page.waitForSelector("#done", { state: "visible", timeout: 10000 });
    const rows = backend.rows("랜딩페이지 상담신청"); assert.equal(rows.length, 2);
    const H = (n) => rows[1][rows[0].indexOf(n)];
    assert.equal(H("고객명/브랜드명"), "테스트 브랜드"); assert.equal(H("연락처"), "010-1234-5678"); assert.equal(H("이메일"), "client@example.com");
    assert.equal(H("고객 유형"), "기존 의류 쇼핑몰"); assert.equal(H("제작 품목"), "맨투맨"); assert.equal(H("제작 수량"), "50~99장");
    assert.equal(H("예상 예산"), "300~500만원"); assert.equal(H("제작 희망 시기"), "1~2개월"); assert.equal(H("마케팅 수신 동의"), "동의");
    assert.equal(H("광고 유입 경로"), "메타광고"); assert.equal(H("utm_campaign"), "winter_test"); assert.equal(H("fbclid"), "FB123");
    assert.equal(H("첨부파일").split("\n").length, 2); assert.equal(backend.files.length, 2);
    const key = log.posts.at(-1).submissionKey;
    const f = await fb(page); const leads = f.filter((a) => a[1] === "Lead");
    assert.equal(leads.length, 1); assert.equal(leads[0][3].eventID, key);
    const d = await dl(page);
    assert.equal(d.filter((a) => a[0] === "event" && a[1] === "generate_lead").length, 1);
    const conv = d.filter((a) => a[0] === "event" && a[1] === "conversion");
    assert.equal(conv.length, 1); assert.equal(conv[0][2].send_to, "AW-123456789/LeadLabel"); assert.equal(conv[0][2].transaction_id, key);
  });
  if (shots) await page.locator("#apply").screenshot({ path: path.join(shots, "desktop-done.png") });
  await check("카카오톡 상담 버튼 → 새 창 열림 + kakao_click/Contact 이벤트", async () => {
    const [popup] = await Promise.all([context.waitForEvent("page"), page.click('#done [data-kakao="done"]')]);
    assert.match(popup.url(), /^https:\/\/open\.kakao\.com\/o\/sxDGCT4h/);
    await popup.close();
    const f = await fb(page); assert.ok(f.some((a) => a[0] === "track" && a[1] === "Contact"));
    assert.ok((await events(page)).includes("kakao_click"));
  });
  await context.close();

  /* ===== 2. 실패 → 재시도, 중복 제출 ===== */
  const b2 = makeBackend();
  const s2 = await setup(browser, { backend: b2, failNext: 1 });
  await s2.page.goto(base, { waitUntil: "networkidle" });
  await check("저장 실패 시 오류 안내 + 입력값 유지 + 다시 신청하기(같은 접수 ID)로 1건만 저장", async () => {
    await fillRequired(s2.page); await s2.page.waitForTimeout(3100);
    await s2.page.click("#submit");
    await s2.page.waitForSelector("#msg.e", { timeout: 10000 });
    assert.match(await s2.page.textContent("#msg"), /저장하지 못했습니다.*다시 신청하기/);
    assert.equal(await s2.page.inputValue("#name"), "테스트 브랜드");
    assert.equal((await fb(s2.page)).filter((a) => a[1] === "Lead").length, 0);
    await s2.page.click("#retry");
    await s2.page.waitForSelector("#done", { state: "visible", timeout: 10000 });
    assert.equal(s2.log.posts.length, 2); assert.equal(s2.log.posts[0].submissionKey, s2.log.posts[1].submissionKey);
    assert.equal(b2.rows("랜딩페이지 상담신청").length, 2);
    assert.equal((await fb(s2.page)).filter((a) => a[1] === "Lead").length, 1);
    assert.equal(s2.log.posts[0].channel, "직접 유입");
  });
  await check("더블 클릭: 전송 중 버튼 비활성 → 요청 1회", async () => {
    const before = s2.log.posts.length;
    await s2.page.reload({ waitUntil: "networkidle" });
    await fillRequired(s2.page, { phone: "010-2222-3333" }); await s2.page.waitForTimeout(3100);
    await s2.page.dblclick("#submit");
    await s2.page.waitForSelector("#done", { state: "visible", timeout: 10000 });
    assert.equal(s2.log.posts.length - before, 1);
  });
  await check("같은 번호로 곧바로 다시 신청 → '이미 접수' 안내, 새 행 · Lead 전환 없음", async () => {
    await s2.page.reload({ waitUntil: "networkidle" });
    await fillRequired(s2.page, { phone: "010-2222-3333" }); await s2.page.waitForTimeout(3100);
    await s2.page.click("#submit");
    await s2.page.waitForSelector("#done", { state: "visible", timeout: 10000 });
    assert.match(await s2.page.textContent("#doneText"), /이미 접수된 신청/);
    assert.equal(b2.rows("랜딩페이지 상담신청").length, 3);
    assert.equal((await fb(s2.page)).filter((a) => a[1] === "Lead").length, 0);
  });
  await check("3초 안에 제출(봇) → 서버 거절 메시지", async () => {
    await s2.page.goto(base, { waitUntil: "domcontentloaded" });
    await s2.page.evaluate(() => {
      document.querySelector("#name").value = "봇 테스트"; document.querySelector("#phone").value = "010-4444-5555";
      document.querySelector('input[name="items"]').checked = true; document.querySelector('input[name="qty"]').checked = true;
      document.querySelector("#privacy").checked = true; document.querySelector("#submit").click();
    });
    await s2.page.waitForSelector("#msg.e", { timeout: 10000 });
    assert.match(await s2.page.textContent("#msg"), /잠시 후 다시 신청/);
  });
  await s2.context.close();

  /* ===== 3. 테스트 모드 · 성과 미리보기 · endpoint 없음 ===== */
  const b3 = makeBackend();
  const s3 = await setup(browser, { backend: b3 });
  await s3.page.goto(base + "?test=1", { waitUntil: "networkidle" });
  await check("?test=1: 테스트 탭에 저장, 광고 스크립트 · 전환 미전송", async () => {
    assert.ok(await s3.page.isVisible("#testbar"));
    await fillRequired(s3.page); await s3.page.waitForTimeout(3100); await s3.page.click("#submit");
    await s3.page.waitForSelector("#done", { state: "visible", timeout: 10000 });
    assert.equal(b3.rows("랜딩페이지 테스트").length, 2); assert.equal(b3.rows("랜딩페이지 상담신청").length, 0);
    assert.equal((await fb(s3.page)).length, 0);
    assert.equal(await s3.page.evaluate(() => !!window.__gtagLoaded), false);
  });
  await s3.page.goto(base + "?preview=1", { waitUntil: "networkidle" });
  await check("?preview=1: 검증 전 성과 4개를 '검증 전' · '예상치' 배지와 함께 표시", async () => {
    assert.ok(await s3.page.isVisible("#results"));
    assert.equal(await s3.page.locator(".stat").count(), 4);
    assert.equal(await s3.page.locator(".stat em.unv").count(), 4);
    assert.equal(await s3.page.locator(".stat em.exp").count(), 1);
  });
  if (shots) await s3.page.locator("#results").screenshot({ path: path.join(shots, "stats-preview.png") });
  await s3.context.close();
  const s4 = await setup(browser, { backend: makeBackend(), config: CONFIG().replace(`endpoint: "${ENDPOINT}"`, 'endpoint: ""') });
  await s4.page.goto(base, { waitUntil: "networkidle" });
  await check("endpoint 미설정: 접수된 척하지 않고 카카오톡 · 전화 안내", async () => {
    await fillRequired(s4.page); await s4.page.click("#submit");
    assert.match(await s4.page.textContent("#msg"), /준비하고 있습니다/);
    assert.equal(await s4.page.isVisible("#done"), false);
    assert.equal(s4.log.posts.length, 0);
  });
  await s4.context.close();

  /* ===== 4. 모바일 ===== */
  const b5 = makeBackend();
  const s5 = await setup(browser, { mobile: true, backend: b5 });
  await s5.page.goto(base + "?utm_source=naver&utm_medium=search", { waitUntil: "networkidle" });
  await check("모바일: 가로 스크롤 없음, 하단 고정 상담 버튼 표시 → 양식 도달 시 숨김", async () => {
    assert.equal(await s5.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    assert.ok(await s5.page.isVisible("#fixed .btn-p"));
    assert.equal(await s5.page.isVisible(".top nav"), false);
    await s5.page.click("#fixed .btn-p"); await s5.page.waitForTimeout(1200);
    assert.ok(await s5.page.locator("#fixed").evaluate((e) => e.classList.contains("hide")));
    const f = await fb(s5.page); assert.ok(f.some((a) => a[1] === "ConsultClick" && a[2].location === "mobile_fixed"));
  });
  await check("모바일: 버튼형 선택지 터치 영역 44px 이상, 신청 성공", async () => {
    const h = await s5.page.locator("#qtyList span").first().evaluate((e) => e.getBoundingClientRect().height);
    assert.ok(h >= 44, "chip height " + h);
    await s5.page.tap("#name"); await fillRequired(s5.page, { phone: "010-7777-8888" }); await s5.page.waitForTimeout(3100);
    await s5.page.tap("#submit");
    await s5.page.waitForSelector("#done", { state: "visible", timeout: 10000 });
    const rows = b5.rows("랜딩페이지 상담신청"); assert.equal(rows[1][rows[0].indexOf("광고 유입 경로")], "네이버");
  });
  if (shots) {
    await s5.page.goto(base, { waitUntil: "networkidle" });
    await s5.page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 500) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 30)); } scrollTo(0, 0); });
    await loadAll(s5.page);
    await s5.page.screenshot({ path: path.join(shots, "mobile-first.png") });
    await s5.page.screenshot({ path: path.join(shots, "mobile-full.png"), fullPage: true });
  }
  await s5.context.close();

  /* ===== 5. 태블릿 ===== */
  const s6 = await setup(browser, { backend: makeBackend() });
  await s6.page.setViewportSize({ width: 820, height: 1180 });
  await s6.page.goto(base, { waitUntil: "networkidle" });
  await check("태블릿(820px): 가로 스크롤 없음", async () => {
    assert.equal(await s6.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  });
  if (shots) await s6.page.screenshot({ path: path.join(shots, "tablet-first.png") });
  await s6.context.close();
} finally {
  await browser.close(); server.close();
}
const failed = results.filter((r) => r[0] === "FAIL");
console.log(`\n${results.length - failed.length}/${results.length} passed`);
process.exit(failed.length ? 1 : 0);
