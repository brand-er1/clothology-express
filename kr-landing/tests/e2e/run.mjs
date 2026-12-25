// 한국 랜딩 e2e 테스트. 모의 Supabase로 빌드·실행하고 Playwright로 PC/모바일·신청서·DB 저장·관리자 화면·광고 이벤트를 확인한다.
// 실제 Supabase·Meta·Google·카카오에는 전혀 접속하지 않는다(외부 스크립트는 가짜로 대체).
// 사용법: npm run test:e2e   (SKIP_BUILD=1 이면 다시 빌드하지 않음)
import { spawn, execSync } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import path from "node:path";
import fs from "node:fs";
import { startMock, KEYS, USERS, SHEET_SECRET } from "./mock-supabase.mjs";

const require = createRequire(import.meta.url);
const { chromium, devices } = require("playwright");
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const MOCK_PORT = 54398, APP_PORT = 3299, APP = `http://localhost:${APP_PORT}`;
const OUT = process.env.E2E_OUT || path.join(ROOT, "tests/e2e/.out");
fs.mkdirSync(OUT, { recursive: true });

const env = {
  ...process.env,
  NEXT_DIST_DIR: ".next-e2e",
  NEXT_TELEMETRY_DISABLED: "1",
  NEXT_PUBLIC_SITE_URL: APP,
  NEXT_PUBLIC_SUPABASE_URL: `http://127.0.0.1:${MOCK_PORT}`,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: KEYS.anon,
  SUPABASE_SERVICE_ROLE_KEY: KEYS.service,
  NEXT_PUBLIC_META_PIXEL_ID: "000000000000000",
  NEXT_PUBLIC_GA4_ID: "G-TEST000000",
  NEXT_PUBLIC_KAKAO_URL: "https://open.kakao.com/o/e2e-test",
  NEXT_PUBLIC_TEL: "070-0000-0000",
  META_CAPI_ACCESS_TOKEN: "capi-test-token",
  META_GRAPH_BASE: `http://127.0.0.1:${MOCK_PORT}/graph`,
  INQUIRY_NOTIFY_WEBHOOK_URL: `http://127.0.0.1:${MOCK_PORT}/hook`,
  IP_HASH_SALT: "e2e-salt",
  GOOGLE_SHEET_WEBHOOK_URL: `http://127.0.0.1:${MOCK_PORT}/sheet`,
  GOOGLE_SHEET_WEBHOOK_SECRET: SHEET_SECRET
};

let pass = 0, fail = 0;
async function check(name, fn) {
  try { await fn(); pass++; console.log(`  ✓ ${name}`); }
  catch (e) { fail++; console.log(`  ✗ ${name}\n      ${String(e?.stack ?? e).split("\n").slice(0, 4).join("\n      ")}`); }
}
const assert = (c, m) => { if (!c) throw new Error(m); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const mock = await startMock(MOCK_PORT);
if (!process.env.SKIP_BUILD) { console.log("build (mock env)…"); execSync("npx next build", { cwd: ROOT, env, stdio: "ignore" }); }
const app = spawn("npx", ["next", "start", "-p", String(APP_PORT)], { cwd: ROOT, env, stdio: "ignore", detached: true });
for (let i = 0; i < 100; i++) { try { if ((await fetch(APP)).ok) break; } catch {} await sleep(200); }

const browser = await chromium.launch();
// 外部スクリプトのスタブ: fbq の呼び出しを window.__fbq に記録
async function stubs(ctx) {
  await ctx.route("https://connect.facebook.net/**", (r) => r.fulfill({ contentType: "text/javascript", body:
    "(function(){var n=window.fbq;window.__fbq=window.__fbq||[];(n.queue||[]).forEach(function(a){window.__fbq.push(Array.prototype.slice.call(a))});n.queue=[];n.callMethod=function(){window.__fbq.push(Array.prototype.slice.call(arguments))};})();" }));
  await ctx.route("https://www.googletagmanager.com/**", (r) => r.fulfill({ contentType: "text/javascript", body: "" }));
  await ctx.route("https://open.kakao.com/**", (r) => r.fulfill({ contentType: "text/html", body: "<title>kakao stub</title>" }));
}
const consent = (v) => `localStorage.setItem("brander_kr_consent_v1", ${JSON.stringify(v)})`;
const fbq = (p) => p.evaluate(() => (window.__fbq || []).map((a) => ({ m: a[0], name: a[1], data: a[2], opt: a[3] })));
const gtagEvents = (p) => p.evaluate(() => (window.dataLayer || []).map((a) => Array.prototype.slice.call(a)).filter((a) => a[0] === "event").map((a) => a[1]));
const PNG = Buffer.from("89504e470d0a1a0a0000000d4948445200000010000000100802000000909168360000001c4944415478da63fccfc0f09f8172a07fd4805103461d30ea80a1e100005f1c1ff1a0d0b2c40000000049454e44ae426082", "hex");

async function fillRequired(p, phone) {
  await p.fill("#name", "홍길동");
  await p.fill("#phone", phone);
  await p.locator('label.chip:has(input[name="productionType"][value="launch"])').click();
  await p.locator('label:has(input[name="privacy"])').first().click();
}

console.log("\n[페이지 표시]");
for (const [label, opts] of [["PC 1440", { viewport: { width: 1440, height: 900 } }], ["Tablet 820", { viewport: { width: 820, height: 1180 } }], ["iPhone 13", devices["iPhone 13"]]]) {
  await check(`${label}: 오류 없음·가로 스크롤 없음·주요 섹션 표시`, async () => {
    const ctx = await browser.newContext(opts); await stubs(ctx); const p = await ctx.newPage();
    const errs = []; p.on("pageerror", (e) => errs.push(String(e))); p.on("console", (m) => m.type() === "error" && errs.push(m.text()));
    await p.goto(APP, { waitUntil: "networkidle" });
    for (const id of ["about", "apparel", "teamwear", "budget", "process", "portfolio", "ai", "guide", "contact"]) assert(await p.locator(`#${id}`).count() === 1, `#${id} 없음`);
    assert(await p.locator("h1").innerText().then((t) => t.includes("생산은 브랜더가")), "h1");
    assert((await p.locator("nav[aria-label=\"페이지 메뉴\"] a").count()) === 9, "메뉴 9개");
    assert(!(await p.content()).includes("제작 의향"), "제작 의향 수치가 남아 있음");
    assert(await p.locator("#guide details").count() === 10, "가이드 10개");
    assert(await p.locator('input[name="productionType"]').count() === 6, "상담 유형 6개");
    assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "가로 스크롤 있음");
    assert(!(await p.content()).includes("크라우드펀딩"), "크라우드펀딩 문구가 있음");
    const sticky = await p.locator("[data-sticky]").isVisible();
    assert(label === "iPhone 13" ? sticky : !sticky, `하단 고정 바 표시 오류 (${sticky})`);
    if (label === "iPhone 13") {
      const t = await p.locator("[data-sticky]").innerText(); assert(t.includes("카카오톡 상담") && t.includes("무료 견적 받기"), "고정 바 문구");
    }
    assert(errs.length === 0, "console error: " + errs.join(" | "));
    await p.screenshot({ path: path.join(OUT, `top-${label.replace(/\s/g, "")}.png`) });
    await ctx.close();
  });
}

console.log("\n[동의·광고 이벤트]");
await check("Meta 픽셀 기본 코드가 <head>에 있고 접속 시 PageView 전송(동의하면 GA4도 이어서)", async () => {
  const ctx = await browser.newContext(); await stubs(ctx); const p = await ctx.newPage();
  const ext = []; p.on("request", (r) => /facebook\.net|googletagmanager/.test(r.url()) && ext.push(r.url()));
  const html = await (await fetch(APP)).text();
  assert(html.includes("fbq('init', \"000000000000000\")") && html.includes("connect.facebook.net/en_US/fbevents.js") && html.includes("facebook.com/tr?id=000000000000000"), "head에 픽셀 코드 없음");
  await p.goto(APP, { waitUntil: "networkidle" });
  assert(await p.getByRole("button", { name: "동의" , exact: true }).isVisible(), "동의 배너 없음");
  assert(ext.some((u) => u.includes("fbevents")), "픽셀 로드 안 됨");
  const ev = await fbq(p);
  assert(ev.filter((e) => e.m === "init" && e.name === "000000000000000").length === 1 && ev.filter((e) => e.m === "track" && e.name === "PageView").length === 1, "PageView " + JSON.stringify(ev));
  await p.getByRole("button", { name: "동의" , exact: true }).click(); await p.waitForTimeout(500);
  assert(ext.some((u) => u.includes("gtag")), "GA4 로드 안 됨");
  assert((await fbq(p)).filter((e) => e.m === "init").length === 1, "픽셀 init 중복");
  await ctx.close();
});
await check("「필수만 허용」→ 측정 중단, 새로고침 후 외부 태그를 불러오지 않음", async () => {
  const ctx = await browser.newContext(); await stubs(ctx); const p = await ctx.newPage();
  const ext = []; p.on("request", (r) => /facebook\.net|googletagmanager/.test(r.url()) && ext.push(r.url()));
  await p.goto(APP, { waitUntil: "networkidle" });
  await p.getByRole("button", { name: "필수만 허용" }).click(); await p.waitForTimeout(300);
  assert((await fbq(p)).some((e) => e.m === "consent" && e.name === "revoke"), "픽셀 consent revoke 없음");
  ext.length = 0; await p.reload({ waitUntil: "networkidle" });
  assert(ext.length === 0 && !(await p.getByRole("button", { name: "동의" , exact: true }).isVisible()), "거부 후 동작");
  assert((await p.evaluate(() => typeof window.fbq)) === "undefined", "거부 후에도 fbq 있음");
  await ctx.close();
});

const ctxA = await browser.newContext({ viewport: { width: 1280, height: 860 } }); await stubs(ctxA);
await ctxA.addInitScript(consent("granted"));
const pa = await ctxA.newPage();
await pa.goto(`${APP}/?utm_source=instagram&utm_medium=paid&utm_campaign=kr_launch_1212&utm_content=hoodie_stripe_a&utm_term=oem&fbclid=IwAR_e2e`, { waitUntil: "networkidle" });
await check("ViewContent: 생산·납품 영역이 보이면 1번만", async () => {
  await pa.locator("#apparel").scrollIntoViewIfNeeded(); await pa.waitForTimeout(500);
  await pa.locator("#guide").scrollIntoViewIfNeeded(); await pa.locator("#apparel").scrollIntoViewIfNeeded(); await pa.waitForTimeout(300);
  const n = (await fbq(pa)).filter((e) => e.name === "ViewContent").length; assert(n === 1, `ViewContent ${n}회`);
  assert((await gtagEvents(pa)).includes("view_content"), "GA view_content 없음");
});
await check("신청서에서 품목 선택 → SelectItem 전송", async () => {
  await pa.locator('label.chip:has(input[name="productionType"][value="launch"])').click();
  await pa.locator('label.chip:has(input[name="items"][value="맨투맨"])').click();
  assert(await pa.locator('input[name="items"][value="맨투맨"]').isChecked(), "맨투맨 선택 안 됨");
  const ev = await fbq(pa); assert(ev.some((e) => e.m === "trackCustom" && e.name === "SelectItem" && e.data.item === "맨투맨"), "SelectItem 없음");
});
await check("고객 유형 탭 CTA → 상담 유형 자동 선택", async () => {
  await pa.locator("#seg-enterprise").click();
  await pa.locator('[data-cta="segment_enterprise"]').click(); await pa.waitForTimeout(500);
  assert(await pa.locator('input[name="productionType"][value="enterprise"]').isChecked(), "enterprise 미선택");
  assert(await pa.locator('label[for="company"]').innerText().then((t) => t.includes("회사명") && t.includes("필수")), "기업 상담은 회사명 필수");
  await pa.locator('[data-cta="apparel_top"]').click(); await pa.waitForTimeout(300);
  assert(await pa.locator('input[name="productionType"][value="launch"]').isChecked(), "launch 미선택");
});
await check("단체복 카탈로그 → 견적 바구니 → 신청서에 품목·유형 채움", async () => {
  await pa.locator("#teamwear").scrollIntoViewIfNeeded();
  await pa.locator('#teamwear li:has-text("단체 후드티") button[aria-label="네이비"]').click();
  await pa.locator('#teamwear li:has-text("단체 후드티") button:has-text("견적에 담기")').click();
  await pa.locator('#teamwear button:has-text("선택 품목으로 견적 신청")').click(); await pa.waitForTimeout(500);
  assert(await pa.locator('input[name="productionType"][value="teamwear"]').isChecked(), "teamwear 미선택");
  assert(await pa.locator("#contact").innerText().then((t) => t.includes("단체 후드티 · 네이비")), "견적 바구니가 신청서에 없음");
  await pa.evaluate(() => localStorage.removeItem("brander_kr_cart_v1"));
});
await check("카카오톡 버튼 → Contact + KakaoClick (새 탭), 전화 링크", async () => {
  const [popup] = await Promise.all([pa.waitForEvent("popup"), pa.locator('[data-kakao="contact_box"]').click()]);
  assert(popup.url().startsWith("https://open.kakao.com/o/e2e-test"), "카카오 URL"); await popup.close();
  const ev = await fbq(pa);
  assert(ev.some((e) => e.m === "track" && e.name === "Contact") && ev.some((e) => e.m === "trackCustom" && e.name === "KakaoClick"), "카카오 이벤트 없음");
  assert(await pa.locator('[data-tel="contact_box"]').getAttribute("href") === "tel:07000000000", "전화 링크");
});

console.log("\n[신청서·DB 저장]");
await check("빈칸으로 전송 → 오류 표시, 서버로 보내지 않음", async () => {
  await pa.reload({ waitUntil: "networkidle" });
  let posted = 0; const h = (r) => r.url().includes("/api/inquiries") && posted++; pa.on("request", h);
  await pa.locator('button[type="submit"]').click(); await pa.waitForTimeout(400);
  pa.off("request", h);
  const alerts = await pa.locator('#contact [role="alert"]').allInnerTexts();
  assert(posted === 0, "전송됨"); assert(alerts.some((t) => t.includes("고객명")) && alerts.some((t) => t.includes("전화번호")) && alerts.some((t) => t.includes("동의")), "오류 문구: " + alerts.join("/"));
});
await check("입력 시작 시 FormStart 1번", async () => {
  await pa.fill("#name", "x"); await pa.fill("#phone", "0");
  const n = (await fbq(pa)).filter((e) => e.name === "FormStart").length; assert(n === 1, `FormStart ${n}회`);
});
let saved;
await check("정상 전송 → DB 저장(전 항목·UTM·fbclid·이미지) → 완료 페이지·Lead 1번·CAPI 같은 event_id·알림", async () => {
  await pa.reload({ waitUntil: "networkidle" });
  await fillRequired(pa, "010-1234-5678");
  await pa.locator('label.chip:has(input[name="items"][value="후드티"])').click();
  await pa.locator('label.chip:has(input[name="items"][value="티셔츠"])').click();
  await pa.locator('label.chip:has(input[name="q-stage"][value="샘플 있음"])').click();
  await pa.locator('label.chip:has(input[name="quantity"][value="50-99"])').click();
  await pa.locator('label.chip:has(input[name="budget"][value="1m-3m"])').click();
  await pa.fill("#company", "GILDONG STUDIO"); await pa.fill("#kakaoId", "gildong_kakao"); await pa.fill("#email", "Gildong.E2E@example.kr"); await pa.fill("#instagram", "@gildong.studio");
  await pa.locator('label.chip:has(input[name="desiredDelivery"][value="2~3개월"])').click();
  await pa.setInputFiles("#images", [{ name: "sketch.png", mimeType: "image/png", buffer: PNG }]);
  await pa.waitForTimeout(600);
  await pa.fill("#message", "스트라이프 후드집업을 만들고 싶어요.");
  await pa.waitForTimeout(3000); // 3초 미만 전송은 봇으로 처리
  const before = (await fbq(pa)).filter((e) => e.name === "Lead").length; assert(before === 0, "전송 전 Lead");
  await Promise.all([pa.waitForURL(`${APP}/thanks`, { timeout: 15000 }), pa.locator('button[type="submit"]').click()]);
  await pa.waitForTimeout(1500);
  assert(mock.state.rows.length === 1, `DB 행 수 ${mock.state.rows.length}`);
  saved = mock.state.rows[0];
  const exp = { name: "홍길동", company: "GILDONG STUDIO", email: "gildong.e2e@example.kr", phone: "010-1234-5678", kakao_id: "gildong_kakao", instagram: "gildong.studio", production_type: "launch", quantity: "50-99", budget: "1m-3m", desired_delivery: "2~3개월", utm_source: "instagram", utm_medium: "paid", utm_campaign: "kr_launch_1212", utm_content: "hoodie_stripe_a", utm_term: "oem", fbclid: "IwAR_e2e", traffic_source: "메타광고(인스타그램)", status: "new", privacy_consent: true, tracking_consent: true, is_test: false };
  for (const [k, v] of Object.entries(exp)) assert(saved[k] === v, `${k}: ${saved[k]} != ${v}`);
  assert(saved.items.includes("후드티") && saved.items.includes("티셔츠"), "items " + saved.items);
  assert(saved.message === "[상담 세부 정보]\n- 진행 단계: 샘플 있음\n\n스트라이프 후드집업을 만들고 싶어요.", "message " + saved.message);
  assert(saved.attachments.length === 1 && mock.state.files.has(saved.attachments[0].path), "이미지 저장 안 됨");
  assert(String(saved.fbc).startsWith("fb.1.") && saved.fbc.endsWith("IwAR_e2e"), "fbc " + saved.fbc);
  const leads = (await fbq(pa)).filter((e) => e.name === "Lead");
  assert(leads.length === 1 && leads[0].opt?.eventID === saved.submission_key, "Lead/eventID " + JSON.stringify(leads));
  const crs = (await fbq(pa)).filter((e) => e.name === "CompleteRegistration");
  assert(crs.length === 1 && crs[0].m === "track", "CompleteRegistration " + JSON.stringify(crs));
  assert(mock.state.capi.length === 1, "CAPI 호출 " + mock.state.capi.length);
  const ce = mock.state.capi[0].body.data[0];
  assert(ce.event_name === "Lead" && ce.event_id === saved.submission_key && ce.user_data.ph?.[0]?.length === 64 && ce.custom_data.currency === "KRW" && !JSON.stringify(ce).includes("1234-5678"), "CAPI 이벤트");
  assert(mock.state.hooks.length === 1 && !mock.state.hooks[0].text.includes("gildong.e2e") && !mock.state.hooks[0].text.includes("1234-5678"), "알림에 연락처 포함/알림 없음");
  assert(saved.capi_sent_at && saved.notified_at, "capi_sent_at / notified_at 기록 안 됨");
  const t = await pa.locator("main").innerText();
  assert(t.includes("상담 신청이") && t.includes("카카오톡으로 상담하기"), "완료 페이지 문구");
  await pa.screenshot({ path: path.join(OUT, "thanks.png"), fullPage: true });
});
await check("완료 페이지 새로고침 시 Lead 재전송 안 함", async () => {
  await pa.reload({ waitUntil: "networkidle" }); await pa.waitForTimeout(400);
  const n = (await fbq(pa)).filter((e) => e.name === "Lead" || e.name === "CompleteRegistration").length; assert(n === 0, "새로고침으로 Lead");
});
await check("같은 전화번호로 재전송 → 중복 처리(행 추가·Lead 없음)", async () => {
  await pa.goto(APP, { waitUntil: "networkidle" });
  await fillRequired(pa, "01012345678"); await pa.waitForTimeout(3100);
  await Promise.all([pa.waitForURL(`${APP}/thanks`), pa.locator('button[type="submit"]').click()]);
  await pa.waitForTimeout(500);
  assert(mock.state.rows.length === 1, "행이 늘어남");
  assert((await pa.locator("main").innerText()).includes("이미 접수되어"), "중복 안내 없음");
  assert((await fbq(pa)).filter((e) => e.name === "Lead" || e.name === "CompleteRegistration").length === 0, "중복인데 Lead");
});
await ctxA.close();

await check("완료 페이지 직접 접속은 첫 화면으로", async () => {
  const ctx = await browser.newContext(); const p = await ctx.newPage();
  await p.goto(`${APP}/thanks`); await p.waitForURL(`${APP}/`, { timeout: 5000 }); await ctx.close();
});
await check("DB 저장 실패 → 오류 표시·페이지 유지·Lead/CAPI 없음, 복구 후 재전송 성공", async () => {
  const ctx = await browser.newContext(devices["iPhone 13"]); await stubs(ctx); await ctx.addInitScript(consent("granted")); const p = await ctx.newPage();
  await p.goto(APP, { waitUntil: "networkidle" });
  mock.state.failInsert = true; const capi0 = mock.state.capi.length;
  await fillRequired(p, "010-2222-3333"); await p.waitForTimeout(3100);
  await p.locator('button[type="submit"]').click(); await p.waitForTimeout(1500);
  assert(p.url() === `${APP}/`, "페이지 이동함"); assert((await p.locator("#contact").innerText()).includes("전송에 실패했습니다"), "오류 문구 없음");
  assert((await fbq(p)).filter((e) => e.name === "Lead").length === 0 && mock.state.capi.length === capi0, "실패 시 Lead/CAPI");
  await p.screenshot({ path: path.join(OUT, "form-error-sp.png") });
  mock.state.failInsert = false;
  await Promise.all([p.waitForURL(`${APP}/thanks`), p.locator('button[type="submit"]').click()]);
  assert(mock.state.rows.some((r) => r.phone === "010-2222-3333"), "재전송 저장 안 됨");
  assert((await fbq(p)).filter((e) => e.name === "Lead").length === 1, "재전송 성공 Lead 1번");
  await ctx.close();
});
await check("추적 미동의 전송 → 저장되지만 Pixel/CAPI 전송 안 함", async () => {
  const ctx = await browser.newContext(); await stubs(ctx); await ctx.addInitScript(consent("denied")); const p = await ctx.newPage();
  await p.goto(APP, { waitUntil: "networkidle" }); const capi0 = mock.state.capi.length;
  await fillRequired(p, "010-4444-5555"); await p.waitForTimeout(3100);
  await Promise.all([p.waitForURL(`${APP}/thanks`), p.locator('button[type="submit"]').click()]); await p.waitForTimeout(1200);
  const r = mock.state.rows.find((x) => x.phone === "010-4444-5555");
  assert(r && r.tracking_consent === false && r.fbp === null, "행/동의 플래그");
  assert(mock.state.capi.length === capi0 && (await p.evaluate(() => typeof window.fbq)) === "undefined", "미동의인데 전송됨");
  await ctx.close();
});
await check("테스트 모드(?test=1) → is_test 저장, Lead·CAPI 없음", async () => {
  const ctx = await browser.newContext(); await stubs(ctx); await ctx.addInitScript(consent("granted")); const p = await ctx.newPage();
  const perr = []; p.on("pageerror", (e) => perr.push(String(e)));
  await p.goto(`${APP}/?test=1`, { waitUntil: "networkidle" }); const capi0 = mock.state.capi.length;
  assert(perr.length === 0, "테스트 모드 오류(하이드레이션 등): " + perr.join(" | "));
  assert(await p.getByText("테스트 모드").isVisible(), "테스트 모드 표시 없음");
  await fillRequired(p, "010-6666-7777"); await p.waitForTimeout(3100);
  await Promise.all([p.waitForURL(`${APP}/thanks`), p.locator('button[type="submit"]').click()]); await p.waitForTimeout(1200);
  assert(mock.state.rows.find((x) => x.phone === "010-6666-7777")?.is_test === true, "is_test");
  assert((await fbq(p)).filter((e) => e.name === "Lead").length === 0 && mock.state.capi.length === capi0, "테스트인데 Lead/CAPI");
  await ctx.close();
});
await check("API 직접: 봇(즉시 전송)·숨김 항목·다른 사이트 전송 거부", async () => {
  const mk = (over) => { const f = new FormData(); f.set("payload", JSON.stringify({ submissionKey: "k_" + Math.random().toString(36).slice(2) + "xxxxxxxxxx", name: "bot", phone: "010-9999-0000", productionType: "original", privacyConsent: true, website: "", elapsedMs: 5000, ...over })); return f; };
  const n0 = mock.state.rows.length;
  assert((await fetch(`${APP}/api/inquiries`, { method: "POST", body: mk({ elapsedMs: 100 }) })).status === 400, "즉시 전송");
  assert((await fetch(`${APP}/api/inquiries`, { method: "POST", body: mk({ website: "http://spam" }) })).status === 400, "숨김 항목");
  assert((await fetch(`${APP}/api/inquiries`, { method: "POST", body: mk({}), headers: { origin: "https://evil.example" } })).status === 403, "origin");
  assert(mock.state.rows.length === n0, "저장됨");
});
await check("anon 키로는 신청을 읽거나 쓸 수 없음(RLS)", async () => {
  const h = { apikey: KEYS.anon, authorization: `Bearer ${KEYS.anon}` };
  const r = await (await fetch(`http://127.0.0.1:${MOCK_PORT}/rest/v1/kr_inquiries?select=*`, { headers: h })).json();
  assert(Array.isArray(r) && r.length === 0, "anon으로 읽힘");
  const w = await fetch(`http://127.0.0.1:${MOCK_PORT}/rest/v1/kr_inquiries`, { method: "POST", headers: { ...h, "content-type": "application/json" }, body: "{}" });
  assert(w.status >= 400, "anon으로 써짐");
});

await check("구글 시트: 새 탭 「한국 랜딩 상담신청」에만 추가, 기존 탭은 그대로, 기존 고객·재신청 표시, 비밀키 확인", async () => {
  const book = mock.state.book;
  assert(JSON.stringify(book.grid("7~12월 최종")) === mock.state.metaOriginal, "기존 탭이 바뀜");
  assert(book.names().join("|") === "7~12월 최종|한국 랜딩 상담신청", "탭 " + book.names());
  const g = book.grid("한국 랜딩 상담신청"); const head = g[0]; const col = (n) => head.indexOf(n);
  assert(head[0] === "접수일시(KST)" && head.at(-1) === "접수 ID" && col("기존 고객") > 0, "머리글 " + head);
  const body = g.slice(1);
  assert(body.length === mock.state.rows.length, `시트 ${body.length}행 / DB ${mock.state.rows.length}행`);
  const main = body.find((r) => r[col("접수 ID")] === saved.id);
  assert(main && main[col("고객명/브랜드명")] === "홍길동" && main[col("연락처")] === "010-1234-5678" && main[col("utm_content")] === "hoodie_stripe_a" && main[col("제작 방식")] === "브랜드 런칭·자체 제작", "행 " + JSON.stringify(main));
  assert(main[col("기존 고객")] === "기존 잠재고객(7~12월 최종)", "기존 고객 표시: " + main[col("기존 고객")]);
  const other = body.find((r) => r[col("연락처")] === "010-4444-5555");
  assert(other && other[col("기존 고객")] === "", "없는 번호인데 표시: " + other?.[col("기존 고객")]);
  assert(body.find((r) => r[col("연락처")] === "010-6666-7777")?.[col("테스트")] === "Y", "테스트 표시");
  const send = (o) => fetch(`http://127.0.0.1:${MOCK_PORT}/sheet`, { method: "POST", body: JSON.stringify(o) }).then((r) => r.json());
  const n0 = g.length;
  assert((await send({ secret: "wrong", id: "x", headers: ["접수 ID"], row: ["x"] })).ok === false && g.length === n0, "비밀키 없이 기록");
  const r1 = await send({ secret: SHEET_SECRET, id: "re-1", headers: ["접수일시(KST)", "연락처", "기존 고객", "접수 ID"], row: ["2026-12-14 10:00:00", "010-4444-5555", "", "re-1"] });
  assert(r1.ok && /^랜딩 재신청 1회\(최초 \d{4}-\d{2}-\d{2}\)$/.test(g.at(-1)[col("기존 고객")]), "재신청 표시: " + g.at(-1)[col("기존 고객")]);
  await send({ secret: SHEET_SECRET, id: "inj-1", headers: ["고객명/브랜드명", "접수 ID"], row: ["=IMPORTXML(1)", "inj-1"] });
  assert(g.at(-1)[col("고객명/브랜드명")] === "'=IMPORTXML(1)", "수식 방지");
  g.splice(-2, 2); // 직접 넣은 확인용 행 정리
});

await check("관리자 「구글 시트」: 연결 확인 성공, 빠진 신청만 다시 보내기, 비로그인·비관리자 API 거부", async () => {
  assert((await fetch(`${APP}/api/admin/sheet`, { method: "POST", body: JSON.stringify({ action: "check" }) })).status === 401, "비로그인 허용");
  const staffTok = await fetch(`http://127.0.0.1:${MOCK_PORT}/auth/v1/token?grant_type=password`, { method: "POST", headers: { apikey: KEYS.anon, "content-type": "application/json" }, body: JSON.stringify({ email: USERS.staff.email, password: USERS.staff.password }) }).then((r) => r.json());
  assert((await fetch(`${APP}/api/admin/sheet`, { method: "POST", headers: { authorization: `Bearer ${staffTok.access_token}` }, body: JSON.stringify({ action: "sync" }) })).status === 403, "비관리자 허용");
  const g = mock.state.book.grid("한국 랜딩 상담신청"); const idCol = g[0].indexOf("접수 ID");
  const idx = g.findIndex((r) => r[idCol] === saved.id); assert(idx > 0, "메인 행 없음"); g.splice(idx, 1);
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } }); const p = await ctx.newPage();
  await p.goto(`${APP}/admin`, { waitUntil: "networkidle" });
  await p.fill("#ad-email", USERS.admin.email); await p.fill("#ad-pw", USERS.admin.password); await p.getByRole("button", { name: "로그인" }).click();
  await p.getByRole("button", { name: "구글 시트" }).click();
  const snapshot=JSON.stringify(g);
  await p.getByRole("button",{name:"누락 확인 (읽기 전용)"}).click();
  await p.getByText(/누락 1건/).waitFor({timeout:8000});
  assert(JSON.stringify(g)===snapshot,"읽기 전용 조회가 시트를 변경함");
  await p.getByRole("button", { name: /연결 확인/ }).click(); await p.getByText("연결 성공").waitFor({ timeout: 8000 });
  assert(String(g.at(-1)[idCol]).startsWith("connection-test-"), "연결 확인 행 없음");
  const before = g.length;
  await p.getByRole("button", { name: "기존 신청 시트로 보내기" }).click(); await p.getByText(/새로 추가/).waitFor({ timeout: 10000 });
  assert(/새로 추가 1 /.test(await p.locator('[role="status"]').innerText()) && g.length === before + 1 && g.at(-1)[idCol] === saved.id, "다시 보내기");
  await p.screenshot({ path: path.join(OUT, "admin-sheet.png") });
  await ctx.close();
});

console.log("\n[관리자 화면]");
await check("관리자가 아닌 계정은 목록을 못 봄", async () => {
  const ctx = await browser.newContext(); const p = await ctx.newPage();
  await p.goto(`${APP}/admin`, { waitUntil: "networkidle" });
  await p.fill("#ad-email", USERS.staff.email); await p.fill("#ad-pw", USERS.staff.password); await p.getByRole("button", { name: "로그인" }).click();
  await p.getByText("관리자로 등록되어 있지 않습니다").waitFor({ timeout: 5000 });
  await ctx.close();
});
await check("틀린 비밀번호는 로그인 실패", async () => {
  const ctx = await browser.newContext(); const p = await ctx.newPage();
  await p.goto(`${APP}/admin`, { waitUntil: "networkidle" });
  await p.fill("#ad-email", USERS.admin.email); await p.fill("#ad-pw", "wrong"); await p.getByRole("button", { name: "로그인" }).click();
  await p.getByText("로그인에 실패했습니다").waitFor({ timeout: 5000 }); await ctx.close();
});
await check("관리자: 목록·검색/필터·상세·첨부 이미지·상태 변경·메모·CSV·소재별 분석", async () => {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true }); const p = await ctx.newPage();
  await p.goto(`${APP}/admin`, { waitUntil: "networkidle" });
  const head = await (await fetch(`${APP}/admin`)).headers;
  assert(head.get("x-frame-options") === "DENY" && (head.get("x-robots-tag") ?? "").includes("noindex"), "admin 헤더");
  await p.fill("#ad-email", USERS.admin.email); await p.fill("#ad-pw", USERS.admin.password); await p.getByRole("button", { name: "로그인" }).click();
  await p.getByRole("button", { name: "문의 목록", exact: true }).click({ timeout: 8000 });
  assert(await p.locator("[data-consent-banner]").count() === 0, "관리자 화면에 동의 배너");
  assert(await p.evaluate(() => typeof window.fbq === "undefined"), "관리자 화면에서 Pixel 동작");
  await p.waitForTimeout(800);
  const nonTest = mock.state.rows.filter((r) => !r.is_test).length;
  assert((await p.getByText(`총 ${nonTest}건`).count()) === 1, `건수 표시 (기대 ${nonTest})`);
  // 検索
  await p.locator('form input:not([type])').first().fill("GILDONG"); await p.getByRole("button", { name: "조회" }).click(); await p.waitForTimeout(600);
  assert((await p.getByText("총 1건").count()) === 1, "검색 결과");
  await p.locator("tbody tr").first().click(); await p.waitForTimeout(800);
  const aside = p.locator("aside");
  assert((await aside.innerText()).includes("hoodie_stripe_a") && (await aside.innerText()).includes("gildong_kakao"), "상세");
  assert(await aside.locator("img").count() === 1, "첨부 이미지 서명 URL 없음");
  await aside.locator("select").selectOption("quoted"); await aside.locator("textarea").fill("견적서 발송함 (12/13)"); await aside.getByRole("button", { name: "저장" }).click();
  await aside.getByText("저장했습니다").waitFor({ timeout: 5000 });
  assert(saved.status === "quoted" && saved.admin_memo.startsWith("견적서") && saved.updated_by === USERS.admin.id && saved.status_updated_at, "상태/메모 저장 안 됨");
  assert(mock.state.patches.at(-1).role === "admin" && Object.keys(mock.state.patches.at(-1).patch).every((k) => ["status", "admin_memo"].includes(k)), "admin이 status/memo 외 수정");
  // ステータスフィルター
  await p.getByRole("button", { name: "초기화" }).click(); await p.waitForTimeout(400);
  await p.locator("form select").first().selectOption("quoted"); await p.getByRole("button", { name: "조회" }).click(); await p.waitForTimeout(600);
  assert((await p.getByText("총 1건").count()) === 1, "상태 필터");
  await p.screenshot({ path: path.join(OUT, "admin.png") });
  // CSV
  await p.getByRole("button", { name: "초기화" }).click(); await p.waitForTimeout(400);
  const [dl] = await Promise.all([p.waitForEvent("download"), p.getByRole("button", { name: "CSV 다운로드" }).click()]);
  const csv = fs.readFileSync(await dl.path(), "utf8");
  assert(csv.charCodeAt(0) === 0xfeff, "BOM 없음");
  assert(csv.includes("GILDONG STUDIO") && csv.includes("견적 발송") && csv.includes("hoodie_stripe_a") && !csv.includes("010-6666-7777"), "CSV 내용");
  // 소재별 분석
  await p.getByRole("button", { name: "광고 소재별 분석" }).click(); await p.waitForTimeout(700);
  const rep = await p.locator("section table").innerText();
  assert(rep.includes("hoodie_stripe_a"), "소재별 집계");
  await ctx.close();
});

console.log("\n[기타]");
await check("개인정보처리방침·robots·sitemap·OG", async () => {
  const html = await (await fetch(`${APP}/privacy`)).text();
  assert(html.includes("개인정보처리방침") && html.includes("상담 종료일로부터 1년") && html.includes('id="cookie"'), "privacy");
  const robots = await (await fetch(`${APP}/robots.txt`)).text(); assert(robots.includes("Disallow: /admin") && robots.includes("sitemap.xml"), "robots");
  assert((await (await fetch(`${APP}/sitemap.xml`)).text()).includes("/privacy"), "sitemap");
  const top = await (await fetch(APP)).text();
  assert(top.includes('property="og:image"') && top.includes('"@type":"FAQPage"') && top.includes('lang="ko"'), "OG/JSON-LD");
  assert((await fetch(`${APP}/og.jpg`)).ok, "og.jpg");
});

await browser.close();
try { process.kill(-app.pid); } catch {}
await mock.close();
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
