// 日本向けLP の e2e テスト。モック Supabase に向けてビルド・起動し、Playwright で PC/スマホ・フォーム・DB保存・管理画面・広告イベントを確認する。
// 実際の Supabase・Meta・Google・LINE には一切通信しない(外部スクリプトはスタブに差し替え)。
// 使い方: npm run test:e2e   (SKIP_BUILD=1 で再ビルドを省略)
import { spawn, execSync } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import path from "node:path";
import fs from "node:fs";
import { startMock, KEYS, USERS, SHEET_SECRET } from "./mock-supabase.mjs";

const require = createRequire(import.meta.url);
const { chromium, devices } = require("playwright");
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const MOCK_PORT = 54399, APP_PORT = 3199, APP = `http://localhost:${APP_PORT}`;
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
  NEXT_PUBLIC_LINE_URL: "https://line.me/R/ti/p/@e2e-test",
  NEXT_PUBLIC_LINE_ID: "@e2e-test",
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
  await ctx.route("https://line.me/**", (r) => r.fulfill({ contentType: "text/html", body: "<title>LINE stub</title>" }));
}
const consent = (v) => `localStorage.setItem("brander_jp_consent_v1", ${JSON.stringify(v)})`;
const fbq = (p) => p.evaluate(() => (window.__fbq || []).map((a) => ({ m: a[0], name: a[1], data: a[2], opt: a[3] })));
const gtagEvents = (p) => p.evaluate(() => (window.dataLayer || []).map((a) => Array.prototype.slice.call(a)).filter((a) => a[0] === "event").map((a) => a[1]));
const PNG = Buffer.from("89504e470d0a1a0a0000000d4948445200000010000000100802000000909168360000001c4944415478da63fccfc0f09f8172a07fd4805103461d30ea80a1e100005f1c1ff1a0d0b2c40000000049454e44ae426082", "hex");

async function fillRequired(p, email) {
  await p.fill("#name", "山田 花子");
  await p.fill("#email", email);
  await p.locator('label.chip:has(input[name="productionType"][value="original"])').click();
  await p.locator('label:has(input[name="privacy"])').first().click();
}

console.log("\n[ページ表示]");
for (const [label, opts] of [["PC 1440", { viewport: { width: 1440, height: 900 } }], ["Tablet 820", { viewport: { width: 820, height: 1180 } }], ["iPhone 13", devices["iPhone 13"]]]) {
  await check(`${label}: エラーなし・横スクロールなし・主要セクション表示`, async () => {
    const ctx = await browser.newContext(opts); await stubs(ctx); const p = await ctx.newPage();
    const errs = []; p.on("pageerror", (e) => errs.push(String(e))); p.on("console", (m) => m.type() === "error" && errs.push(m.text()));
    await p.goto(APP, { waitUntil: "networkidle" });
    for (const id of ["services", "contact", "faq"]) assert(await p.locator(`#${id}`).count() === 1, `#${id} がない`);
    assert(await p.locator("h1").innerText().then((t) => t.includes("韓国のものづくり")), "h1");
    assert((await p.locator("main section").first().innerText()).includes("チームウェア・ユニフォームも制作可能"), "ヒーローに団体服の記載なし");
    assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "横スクロールあり");
    assert(!(await p.content()).includes("クラウドファンディング"), "クラウドファンディングの記載がある");
    const sticky = await p.locator("[data-sticky]").isVisible();
    assert(label === "iPhone 13" ? sticky : !sticky, `固定バー表示が不正 (${sticky})`);
    if (label === "iPhone 13") {
      const t = await p.locator("[data-sticky]").innerText(); assert(t.includes("LINEで相談") && t.includes("無料見積もり"), "固定バーの文言");
    }
    assert(errs.length === 0, "console error: " + errs.join(" | "));
    await p.screenshot({ path: path.join(OUT, `top-${label.replace(/\s/g, "")}.png`) });
    await ctx.close();
  });
}

console.log("\n[同意・広告イベント]");
await check("Meta Pixel 基本コードが <head> にあり、表示時に PageView を送信(同意すると GA4 も継続)", async () => {
  const ctx = await browser.newContext(); await stubs(ctx); const p = await ctx.newPage();
  const ext = []; p.on("request", (r) => /facebook\.net|googletagmanager/.test(r.url()) && ext.push(r.url()));
  const html = await (await fetch(APP)).text();
  assert(html.includes("fbq('init', \"000000000000000\")") && html.includes("connect.facebook.net/en_US/fbevents.js") && html.includes("facebook.com/tr?id=000000000000000"), "head に Pixel コードがない");
  await p.goto(APP, { waitUntil: "networkidle" });
  assert(await p.getByRole("button", { name: "同意する" }).isVisible(), "同意バナーが出ない");
  assert(ext.some((u) => u.includes("fbevents")), "Pixel が読み込まれない");
  const ev = await fbq(p);
  assert(ev.filter((e) => e.m === "init" && e.name === "000000000000000").length === 1 && ev.filter((e) => e.m === "track" && e.name === "PageView").length === 1, "PageView " + JSON.stringify(ev));
  await p.getByRole("button", { name: "同意する" }).click(); await p.waitForTimeout(500);
  assert(ext.some((u) => u.includes("gtag")), "GA4 が読み込まれない");
  assert((await fbq(p)).filter((e) => e.m === "init").length === 1, "Pixel が二重に init された");
  await ctx.close();
});
await check("「必要なもののみ」→ 計測停止、再読み込み後は外部タグを読み込まない(フォームは使える)", async () => {
  const ctx = await browser.newContext(); await stubs(ctx); const p = await ctx.newPage();
  const ext = []; p.on("request", (r) => /facebook\.net|googletagmanager/.test(r.url()) && ext.push(r.url()));
  await p.goto(APP, { waitUntil: "networkidle" });
  await p.getByRole("button", { name: "必要なもののみ" }).click(); await p.waitForTimeout(300);
  assert((await fbq(p)).some((e) => e.m === "consent" && e.name === "revoke"), "Pixel の consent revoke なし");
  ext.length = 0; await p.reload({ waitUntil: "networkidle" });
  assert(ext.length === 0 && !(await p.getByRole("button", { name: "同意する" }).isVisible()), "拒否後の挙動");
  assert((await p.evaluate(() => typeof window.fbq)) === "undefined", "拒否後も fbq がある");
  await ctx.close();
});

const ctxA = await browser.newContext({ viewport: { width: 1280, height: 860 } }); await stubs(ctxA);
await ctxA.addInitScript(consent("granted"));
const pa = await ctxA.newPage();
await pa.goto(`${APP}/?utm_source=instagram&utm_medium=paid&utm_campaign=jp_launch_1212&utm_content=hoodie_stripe_a&utm_term=oem&fbclid=IwAR_e2e`, { waitUntil: "networkidle" });
await check("ViewContent: サービス欄が見えたら1回だけ", async () => {
  await pa.locator("#services").scrollIntoViewIfNeeded(); await pa.waitForTimeout(500);
  await pa.locator("#faq").scrollIntoViewIfNeeded(); await pa.locator("#services").scrollIntoViewIfNeeded(); await pa.waitForTimeout(300);
  const n = (await fbq(pa)).filter((e) => e.name === "ViewContent").length; assert(n === 1, `ViewContent ${n}回`);
  assert((await gtagEvents(pa)).includes("view_content"), "GA view_content なし");
});
await check("フォームでアイテム選択 → SelectItem 送信", async () => {
  await pa.locator('label.chip:has(input[name="items"][value="パーカー"])').click();
  assert(await pa.locator('input[name="items"][value="パーカー"]').isChecked(), "パーカーが選択されていない");
  const ev = await fbq(pa); assert(ev.some((e) => e.m === "trackCustom" && e.name === "SelectItem" && e.data.item === "パーカー"), "SelectItem なし");
});
await check("サービスの CTA → 制作方法が自動選択", async () => {
  await pa.locator('[data-cta="service_02"]').click(); await pa.waitForTimeout(500);
  assert(await pa.locator('input[name="productionType"][value="teamwear"]').isChecked(), "teamwear 未選択");
  await pa.locator('[data-cta="service_01"]').click(); await pa.waitForTimeout(300);
  assert(await pa.locator('input[name="productionType"][value="original"]').isChecked(), "original 未選択");
});
await check("LINE ボタン → Contact + LineClick (別タブで LINE を開く)", async () => {
  const [popup] = await Promise.all([pa.waitForEvent("popup"), pa.locator('[data-line="contact_box"]').click()]);
  assert(popup.url().startsWith("https://line.me/R/ti/p/@e2e-test"), "LINE URL"); await popup.close();
  const ev = await fbq(pa);
  assert(ev.some((e) => e.m === "track" && e.name === "Contact") && ev.some((e) => e.m === "trackCustom" && e.name === "LineClick"), "LINE イベントなし");
  assert(await pa.locator("#contact svg").count() > 0, "QR コードなし");
});

console.log("\n[フォーム・DB保存]");
await check("未入力で送信 → エラー表示、サーバーへ送信しない", async () => {
  await pa.reload({ waitUntil: "networkidle" });
  let posted = 0; const h = (r) => r.url().includes("/api/inquiries") && posted++; pa.on("request", h);
  await pa.locator('button[type="submit"]').click(); await pa.waitForTimeout(400);
  pa.off("request", h);
  const alerts = await pa.locator('#contact [role="alert"]').allInnerTexts();
  assert(posted === 0, "送信された"); assert(alerts.some((t) => t.includes("お名前")) && alerts.some((t) => t.includes("同意")), "エラー文: " + alerts.join("/"));
});
await check("フォーム入力開始で FormStart を1回", async () => {
  await pa.fill("#name", "x"); await pa.fill("#email", "y");
  const n = (await fbq(pa)).filter((e) => e.name === "FormStart").length; assert(n === 1, `FormStart ${n}回`);
});
let saved;
await check("正常送信 → DB保存(全項目・UTM・fbclid・画像) → サンクスページ・Lead 1回・CAPI 同一 event_id・通知", async () => {
  await pa.reload({ waitUntil: "networkidle" });
  await pa.locator('label.chip:has(input[name="items"][value="ジップパーカー"])').click();
  await fillRequired(pa, "hanako.e2e@example.jp");
  await pa.locator('label.chip:has(input[name="items"][value="Tシャツ"])').click();
  await pa.locator('label.chip:has(input[name="quantity"][value="50-99"])').click();
  await pa.locator('label.chip:has(input[name="budget"][value="100k-300k"])').click();
  await pa.fill("#company", "HANAKO STUDIO"); await pa.fill("#lineId", "hanako_line"); await pa.fill("#phone", "090-1234-5678"); await pa.fill("#instagram", "@hanako.studio");
  await pa.locator('label.chip:has(input[name="desiredDelivery"][value="2〜3ヶ月"])').click();
  await pa.setInputFiles("#images", [{ name: "sketch.png", mimeType: "image/png", buffer: PNG }]);
  await pa.waitForTimeout(600);
  await pa.fill("#message", "ストライプのジップパーカーを作りたいです。");
  await pa.waitForTimeout(3000); // 3秒未満の送信はボット扱い
  const before = (await fbq(pa)).filter((e) => e.name === "Lead").length; assert(before === 0, "送信前に Lead");
  await Promise.all([pa.waitForURL(`${APP}/thanks`, { timeout: 15000 }), pa.locator('button[type="submit"]').click()]);
  await pa.waitForTimeout(1500);
  assert(mock.state.rows.length === 1, `DB 行数 ${mock.state.rows.length}`);
  saved = mock.state.rows[0];
  const exp = { name: "山田 花子", company: "HANAKO STUDIO", email: "hanako.e2e@example.jp", phone: "090-1234-5678", line_id: "hanako_line", instagram: "hanako.studio", production_type: "original", quantity: "50-99", budget: "100k-300k", desired_delivery: "2〜3ヶ月", utm_source: "instagram", utm_medium: "paid", utm_campaign: "jp_launch_1212", utm_content: "hoodie_stripe_a", utm_term: "oem", fbclid: "IwAR_e2e", traffic_source: "Meta広告(Instagram)", status: "new", privacy_consent: true, tracking_consent: true, is_test: false };
  for (const [k, v] of Object.entries(exp)) assert(saved[k] === v, `${k}: ${saved[k]} != ${v}`);
  assert(saved.items.includes("ジップパーカー") && saved.items.includes("Tシャツ"), "items " + saved.items);
  assert(saved.attachments.length === 1 && mock.state.files.has(saved.attachments[0].path), "画像が保存されていない");
  assert(String(saved.fbc).startsWith("fb.1.") && saved.fbc.endsWith("IwAR_e2e"), "fbc " + saved.fbc);
  const leads = (await fbq(pa)).filter((e) => e.name === "Lead");
  assert(leads.length === 1 && leads[0].opt?.eventID === saved.submission_key, "Lead/eventID " + JSON.stringify(leads));
  const crs = (await fbq(pa)).filter((e) => e.name === "CompleteRegistration");
  assert(crs.length === 1 && crs[0].m === "track", "CompleteRegistration " + JSON.stringify(crs));
  assert(mock.state.capi.length === 1, "CAPI 呼び出し " + mock.state.capi.length);
  const ce = mock.state.capi[0].body.data[0];
  assert(ce.event_name === "Lead" && ce.event_id === saved.submission_key && ce.user_data.em?.[0]?.length === 64 && !JSON.stringify(ce).includes("hanako.e2e"), "CAPI イベント");
  assert(mock.state.hooks.length === 1 && !mock.state.hooks[0].text.includes("hanako.e2e@example.jp") && !mock.state.hooks[0].text.includes("090-1234"), "通知に個人連絡先が含まれる/通知なし");
  assert(saved.capi_sent_at && saved.notified_at, "capi_sent_at / notified_at 未記録");
  const t = await pa.locator("main").innerText();
  assert(t.includes("お問い合わせありがとうございます") && t.includes("LINEで友だち追加する"), "サンクス文言");
  await pa.screenshot({ path: path.join(OUT, "thanks.png"), fullPage: true });
});
await check("サンクスページを再読み込み・戻るで Lead を再送しない", async () => {
  await pa.reload({ waitUntil: "networkidle" }); await pa.waitForTimeout(400);
  const n = (await fbq(pa)).filter((e) => e.name === "Lead" || e.name === "CompleteRegistration").length; assert(n === 0, "再読み込みで Lead");
});
await check("同じメールで再送信 → 重複扱い(行を増やさない・Lead なし)", async () => {
  await pa.goto(APP, { waitUntil: "networkidle" });
  await fillRequired(pa, "hanako.e2e@example.jp"); await pa.waitForTimeout(3100);
  await Promise.all([pa.waitForURL(`${APP}/thanks`), pa.locator('button[type="submit"]').click()]);
  await pa.waitForTimeout(500);
  assert(mock.state.rows.length === 1, "行が増えた");
  assert((await pa.locator("main").innerText()).includes("すでに受け付けて"), "重複の案内なし");
  assert((await fbq(pa)).filter((e) => e.name === "Lead" || e.name === "CompleteRegistration").length === 0, "重複で Lead");
});
await ctxA.close();

await check("サンクスページへの直接アクセスはトップへ戻す", async () => {
  const ctx = await browser.newContext(); const p = await ctx.newPage();
  await p.goto(`${APP}/thanks`); await p.waitForURL(`${APP}/`, { timeout: 5000 }); await ctx.close();
});
await check("DB保存失敗 → エラー表示・ページに留まる・Lead/CAPI なし、復旧後の再送で成功", async () => {
  const ctx = await browser.newContext(devices["iPhone 13"]); await stubs(ctx); await ctx.addInitScript(consent("granted")); const p = await ctx.newPage();
  await p.goto(APP, { waitUntil: "networkidle" });
  mock.state.failInsert = true; const capi0 = mock.state.capi.length;
  await fillRequired(p, "fail.e2e@example.jp"); await p.waitForTimeout(3100);
  await p.locator('button[type="submit"]').click(); await p.waitForTimeout(1500);
  assert(p.url() === `${APP}/`, "遷移した"); assert((await p.locator("#contact").innerText()).includes("送信に失敗しました"), "エラー文なし");
  assert((await fbq(p)).filter((e) => e.name === "Lead").length === 0 && mock.state.capi.length === capi0, "失敗時に Lead/CAPI");
  await p.screenshot({ path: path.join(OUT, "form-error-sp.png") });
  mock.state.failInsert = false;
  await Promise.all([p.waitForURL(`${APP}/thanks`), p.locator('button[type="submit"]').click()]);
  assert(mock.state.rows.some((r) => r.email === "fail.e2e@example.jp"), "再送で保存されない");
  assert((await fbq(p)).filter((e) => e.name === "Lead").length === 1, "再送成功で Lead 1回");
  await ctx.close();
});
await check("追跡に未同意の送信 → 保存されるが Pixel/CAPI には送らない", async () => {
  const ctx = await browser.newContext(); await stubs(ctx); await ctx.addInitScript(consent("denied")); const p = await ctx.newPage();
  await p.goto(APP, { waitUntil: "networkidle" }); const capi0 = mock.state.capi.length;
  await fillRequired(p, "nocookie.e2e@example.jp"); await p.waitForTimeout(3100);
  await Promise.all([p.waitForURL(`${APP}/thanks`), p.locator('button[type="submit"]').click()]); await p.waitForTimeout(1200);
  const r = mock.state.rows.find((x) => x.email === "nocookie.e2e@example.jp");
  assert(r && r.tracking_consent === false && r.fbp === null, "行/同意フラグ");
  assert(mock.state.capi.length === capi0 && (await p.evaluate(() => typeof window.fbq)) === "undefined", "未同意で送信された");
  await ctx.close();
});
await check("テストモード(?test=1) → is_test で保存、Lead・CAPI なし", async () => {
  const ctx = await browser.newContext(); await stubs(ctx); await ctx.addInitScript(consent("granted")); const p = await ctx.newPage();
  const perr = []; p.on("pageerror", (e) => perr.push(String(e)));
  await p.goto(`${APP}/?test=1`, { waitUntil: "networkidle" }); const capi0 = mock.state.capi.length;
  assert(perr.length === 0, "テストモードでエラー(ハイドレーション等): " + perr.join(" | "));
  assert(await p.getByText("テストモード").isVisible(), "テストモード表示なし");
  await fillRequired(p, "test.e2e@example.jp"); await p.waitForTimeout(3100);
  await Promise.all([p.waitForURL(`${APP}/thanks`), p.locator('button[type="submit"]').click()]); await p.waitForTimeout(1200);
  assert(mock.state.rows.find((x) => x.email === "test.e2e@example.jp")?.is_test === true, "is_test");
  assert((await fbq(p)).filter((e) => e.name === "Lead").length === 0 && mock.state.capi.length === capi0, "テストで Lead/CAPI");
  await ctx.close();
});
await check("API 直接: ボット(即時送信)・ハニーポット・他サイトからの送信を拒否", async () => {
  const mk = (over) => { const f = new FormData(); f.set("payload", JSON.stringify({ submissionKey: "k_" + Math.random().toString(36).slice(2) + "xxxxxxxxxx", name: "bot", email: "bot@example.com", productionType: "original", privacyConsent: true, website: "", elapsedMs: 5000, ...over })); return f; };
  const n0 = mock.state.rows.length;
  assert((await fetch(`${APP}/api/inquiries`, { method: "POST", body: mk({ elapsedMs: 100 }) })).status === 400, "即時送信");
  assert((await fetch(`${APP}/api/inquiries`, { method: "POST", body: mk({ website: "http://spam" }) })).status === 400, "ハニーポット");
  assert((await fetch(`${APP}/api/inquiries`, { method: "POST", body: mk({}), headers: { origin: "https://evil.example" } })).status === 403, "origin");
  assert(mock.state.rows.length === n0, "保存された");
});
await check("anon キーではお問い合わせを読めない・書けない(RLS 想定)", async () => {
  const h = { apikey: KEYS.anon, authorization: `Bearer ${KEYS.anon}` };
  const r = await (await fetch(`http://127.0.0.1:${MOCK_PORT}/rest/v1/jp_inquiries?select=*`, { headers: h })).json();
  assert(Array.isArray(r) && r.length === 0, "anon で読めた");
  const w = await fetch(`http://127.0.0.1:${MOCK_PORT}/rest/v1/jp_inquiries`, { method: "POST", headers: { ...h, "content-type": "application/json" }, body: "{}" });
  assert(w.status >= 400, "anon で書けた");
});

await check("구글 시트: 머리글 1번 + 저장된 문의마다 1행(중복 없음·테스트 표시·수식 방지), 비밀키 틀리면 거부", async () => {
  const g = mock.state.sheet; const head = g[0];
  assert(head[0] === "접수일시(KST)" && head.at(-1) === "접수 ID" && head.includes("이메일") && head.includes("utm_content"), "머리글 " + head);
  const col = (n) => head.indexOf(n);
  const body = g.slice(1).filter((r) => r.some((v) => v !== ""));
  assert(body.length === mock.state.rows.length, `시트 ${body.length}행 / DB ${mock.state.rows.length}행`);
  const ids = body.map((r) => r[col("접수 ID")]); assert(new Set(ids).size === ids.length, "같은 접수 ID 중복");
  const main = body.find((r) => r[col("이메일")] === "hanako.e2e@example.jp");
  assert(main && main[col("이름")] === "山田 花子" && main[col("utm_content")] === "hoodie_stripe_a" && main[col("제작 방식")] === "오리지널 자체제작" && main[col("전화")] === "090-1234-5678" && main[col("첨부 수")] === "1", "행 내용 " + JSON.stringify(main));
  assert(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(main[0]), "접수일시 형식");
  assert(body.find((r) => r[col("이메일")] === "test.e2e@example.jp")?.[col("테스트")] === "Y", "테스트 표시");
  const n0 = g.length;
  const bad = await fetch(`http://127.0.0.1:${MOCK_PORT}/sheet`, { method: "POST", body: JSON.stringify({ secret: "wrong", id: "x", headers: ["접수 ID"], row: ["x"] }) }).then((r) => r.json());
  assert(bad.ok === false && g.length === n0, "비밀키 없이 기록됨");
  const inj = await fetch(`http://127.0.0.1:${MOCK_PORT}/sheet`, { method: "POST", body: JSON.stringify({ secret: SHEET_SECRET, id: "inj-1", headers: ["이름", "접수 ID"], row: ["=IMPORTXML(1)", "inj-1"] }) }).then((r) => r.json());
  assert(inj.ok && g.at(-1)[col("이름")] === "'=IMPORTXML(1)", "수식 방지 " + JSON.stringify(g.at(-1)));
});

console.log("\n[管理画面]");
await check("管理者以外のアカウントは一覧を見られない", async () => {
  const ctx = await browser.newContext(); const p = await ctx.newPage();
  await p.goto(`${APP}/admin`, { waitUntil: "networkidle" });
  await p.fill("#ad-email", USERS.staff.email); await p.fill("#ad-pw", USERS.staff.password); await p.getByRole("button", { name: "로그인" }).click();
  await p.getByText("관리자로 등록되어 있지 않습니다").waitFor({ timeout: 5000 });
  await ctx.close();
});
await check("誤ったパスワードはログイン失敗", async () => {
  const ctx = await browser.newContext(); const p = await ctx.newPage();
  await p.goto(`${APP}/admin`, { waitUntil: "networkidle" });
  await p.fill("#ad-email", USERS.admin.email); await p.fill("#ad-pw", "wrong"); await p.getByRole("button", { name: "로그인" }).click();
  await p.getByText("로그인에 실패했습니다").waitFor({ timeout: 5000 }); await ctx.close();
});
await check("管理者: 一覧・検索/フィルター・詳細・添付画像・状態変更・メモ・CSV・소재별 분석", async () => {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true }); const p = await ctx.newPage();
  await p.goto(`${APP}/admin`, { waitUntil: "networkidle" });
  const head = await (await fetch(`${APP}/admin`)).headers;
  assert(head.get("x-frame-options") === "DENY" && (head.get("x-robots-tag") ?? "").includes("noindex"), "admin ヘッダー");
  await p.fill("#ad-email", USERS.admin.email); await p.fill("#ad-pw", USERS.admin.password); await p.getByRole("button", { name: "로그인" }).click();
  await p.getByText("문의 목록").waitFor({ timeout: 8000 });
  assert(await p.locator("[data-consent-banner]").count() === 0, "管理画面に同意バナー");
  assert(await p.evaluate(() => typeof window.fbq === "undefined"), "管理画面で Pixel が動作");
  await p.waitForTimeout(800);
  const nonTest = mock.state.rows.filter((r) => !r.is_test).length;
  assert((await p.getByText(`총 ${nonTest}건`).count()) === 1, `件数表示 (期待 ${nonTest})`);
  // 検索
  await p.locator('form input:not([type])').first().fill("HANAKO"); await p.getByRole("button", { name: "조회" }).click(); await p.waitForTimeout(600);
  assert((await p.getByText("총 1건").count()) === 1, "検索結果");
  await p.locator("tbody tr").first().click(); await p.waitForTimeout(800);
  const aside = p.locator("aside");
  assert((await aside.innerText()).includes("hoodie_stripe_a") && (await aside.innerText()).includes("hanako_line"), "詳細");
  assert(await aside.locator("img").count() === 1, "添付画像の署名付きURLなし");
  await aside.locator("select").selectOption("quoted"); await aside.locator("textarea").fill("見積書を送付済み (12/13)"); await aside.getByRole("button", { name: "저장" }).click();
  await aside.getByText("저장했습니다").waitFor({ timeout: 5000 });
  assert(saved.status === "quoted" && saved.admin_memo.startsWith("見積書") && saved.updated_by === USERS.admin.id && saved.status_updated_at, "状態/メモが保存されない");
  assert(mock.state.patches.at(-1).role === "admin" && Object.keys(mock.state.patches.at(-1).patch).every((k) => ["status", "admin_memo"].includes(k)), "admin が status/memo 以外を更新");
  // ステータスフィルター
  await p.getByRole("button", { name: "초기화" }).click(); await p.waitForTimeout(400);
  await p.locator("form select").first().selectOption("quoted"); await p.getByRole("button", { name: "조회" }).click(); await p.waitForTimeout(600);
  assert((await p.getByText("총 1건").count()) === 1, "状態フィルター");
  await p.screenshot({ path: path.join(OUT, "admin.png") });
  // CSV
  await p.getByRole("button", { name: "초기화" }).click(); await p.waitForTimeout(400);
  const [dl] = await Promise.all([p.waitForEvent("download"), p.getByRole("button", { name: "CSV 다운로드" }).click()]);
  const csv = fs.readFileSync(await dl.path(), "utf8");
  assert(csv.charCodeAt(0) === 0xfeff, "BOM なし");
  assert(csv.includes("HANAKO STUDIO") && csv.includes("견적 발송") && csv.includes("hoodie_stripe_a") && !csv.includes("test.e2e@example.jp"), "CSV 内容");
  // 소재별 분석
  await p.getByRole("button", { name: "광고 소재별 분석" }).click(); await p.waitForTimeout(700);
  const rep = await p.locator("section table").innerText();
  assert(rep.includes("hoodie_stripe_a"), "소재별 집계");
  await ctx.close();
});

await check("관리자 「구글 시트」: 연결 확인 성공, 빠진 문의만 다시 보내기, 비로그인·비관리자 API 거부", async () => {
  assert((await fetch(`${APP}/api/admin/sheet`, { method: "POST", body: JSON.stringify({ action: "check" }) })).status === 401, "비로그인 허용");
  const staffTok = await fetch(`http://127.0.0.1:${MOCK_PORT}/auth/v1/token?grant_type=password`, { method: "POST", headers: { apikey: KEYS.anon, "content-type": "application/json" }, body: JSON.stringify({ email: USERS.staff.email, password: USERS.staff.password }) }).then((r) => r.json());
  assert((await fetch(`${APP}/api/admin/sheet`, { method: "POST", headers: { authorization: `Bearer ${staffTok.access_token}` }, body: JSON.stringify({ action: "sync" }) })).status === 403, "비관리자 허용");
  const g = mock.state.sheet; const head = g[0]; const idCol = head.indexOf("접수 ID");
  const idx = g.findIndex((r) => r[idCol] === saved.id); assert(idx > 0, "시트에 메인 행 없음");
  g.splice(idx, 1); // 연동 전에 들어온 문의처럼 시트에서 빠진 상태를 만든다
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } }); const p = await ctx.newPage();
  await p.goto(`${APP}/admin`, { waitUntil: "networkidle" });
  await p.fill("#ad-email", USERS.admin.email); await p.fill("#ad-pw", USERS.admin.password); await p.getByRole("button", { name: "로그인" }).click();
  await p.getByRole("button", { name: "구글 시트" }).click();
  await p.getByRole("button", { name: /연결 확인/ }).click();
  await p.getByText("연결 성공").waitFor({ timeout: 8000 });
  assert(String(g.at(-1)[idCol]).startsWith("connection-test-"), "연결 확인 행 없음");
  const before = g.length;
  await p.getByRole("button", { name: "기존 문의 시트로 보내기" }).click();
  await p.getByText(/새로 추가/).waitFor({ timeout: 10000 });
  const txt = await p.locator('[role="status"]').innerText();
  assert(/새로 추가 1 /.test(txt) && g.length === before + 1 && g.at(-1)[idCol] === saved.id, "다시 보내기 결과: " + txt);
  await p.getByRole("button", { name: "기존 문의 시트로 보내기" }).click(); await p.waitForTimeout(1500);
  assert(/새로 추가 0 /.test(await p.locator('[role="status"]').innerText()) && g.length === before + 1, "두 번 누르면 중복 추가됨");
  await p.screenshot({ path: path.join(OUT, "admin-sheet.png") });
  await ctx.close();
});

console.log("\n[その他]");
await check("プライバシーポリシー(越境移転・Cookie)・robots・sitemap・OG", async () => {
  const html = await (await fetch(`${APP}/privacy`)).text();
  assert(html.includes("外国にある第三者への提供") && html.includes("大韓民国") && html.includes('id="cookie"'), "privacy");
  const robots = await (await fetch(`${APP}/robots.txt`)).text(); assert(robots.includes("Disallow: /admin") && robots.includes("sitemap.xml"), "robots");
  assert((await (await fetch(`${APP}/sitemap.xml`)).text()).includes("/privacy"), "sitemap");
  const top = await (await fetch(APP)).text();
  assert(top.includes('property="og:image"') && top.includes('"@type":"FAQPage"') && top.includes('lang="ja"'), "OG/JSON-LD");
  assert((await fetch(`${APP}/og.jpg`)).ok, "og.jpg");
});

await browser.close();
try { process.kill(-app.pid); } catch {}
await mock.close();
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
