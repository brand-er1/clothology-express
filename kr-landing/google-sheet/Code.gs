/** @OnlyCurrentDoc */
/**
 * 브랜더 한국 랜딩(kr-landing) → 구글 시트 「Brand-er 잠재고객」 연동 (Apps Script 웹 앱)
 *
 * 기존 탭(7~12월 최종, 브랜더 고객, 7~12월 등 메타 잠재고객 양식)은 열 구조가 달라 쓰지 않고,
 * 새 탭 「한국 랜딩 상담신청」을 맨 뒤에 만들어 거기에만 추가합니다. 기존 탭은 「기존 고객」 확인을 위해 읽기만 합니다.
 *
 * 설치 (시트 주인 계정으로 한 번만):
 *  1. 시트에서 [확장 프로그램] → [Apps Script] → 이 파일 내용을 Code.gs 에 붙여넣고 저장
 *  2. ⚙️ [프로젝트 설정] → [스크립트 속성] → SHARED_SECRET 추가 (Vercel 의 GOOGLE_SHEET_WEBHOOK_SECRET 과 같은 값)
 *  3. [배포] → [새 배포] → 웹 앱 · 실행 계정: 나 · 액세스 권한: 모든 사용자 → 배포 → 권한 허용
 *  4. 웹 앱 URL(…/exec)을 Vercel(한국 프로젝트)의 GOOGLE_SHEET_WEBHOOK_URL 에 넣고 Redeploy
 *
 * 동작:
 *  - 비밀키가 맞는 요청만 받습니다. 기존 행은 지우거나 덮어쓰지 않고 항상 맨 아래에 추가합니다.
 *  - 같은 접수 ID 는 두 번 추가하지 않습니다.
 *  - 「기존 고객」 열: 다른 탭의 연락처(phone_number 등)와 같으면 「기존 잠재고객(탭 이름)」,
 *    이 탭에 같은 연락처가 이미 있으면 「랜딩 재신청 N회(최초 날짜)」를 적습니다.
 *  - 모든 칸을 텍스트로 기록(010 유지), =, +, -, @ 로 시작하는 값은 앞에 ' 를 붙여 수식 실행을 막습니다.
 */
var SHEET_NAME = "한국 랜딩 상담신청";

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    var body = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    var secret = PropertiesService.getScriptProperties().getProperty("SHARED_SECRET");
    if (!secret || body.secret !== secret) return json_({ ok: false, error: "unauthorized" });
    // 읽기 전용 대조: 접수 ID 열만 반환. 인증 전 호출 불가, 시트에는 쓰지 않음.
    if (body.action === "audit") {
      lock.waitLock(20000);
      var auditSheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
      if (!auditSheet || auditSheet.getLastRow() === 0) return json_({ok:true, ids:[]});
      var auditHeader = auditSheet.getRange(1,1,1,Math.max(1,auditSheet.getLastColumn())).getValues()[0];
      var auditCol = auditHeader.indexOf("접수 ID")+1;
      if (!auditCol) return json_({ok:false,error:"접수 ID 열 없음"});
      var ids = auditSheet.getLastRow() > 1 ? auditSheet.getRange(2,auditCol,auditSheet.getLastRow()-1,1).getValues().map(function(r){return String(r[0]);}).filter(function(id){return /^[0-9a-f-]{36}$/i.test(id);}) : [];
      return json_({ok:true,ids:ids});
    }
    if (!body.id || !Array.isArray(body.row) || !Array.isArray(body.headers)) return json_({ ok: false, error: "bad request" });

    lock.waitLock(20000);
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sh = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME, ss.getSheets().length);

    var lastCol = Math.max(sh.getLastColumn(), 1);
    var first = sh.getRange(1, 1, 1, lastCol).getValues()[0];
    var empty = first.every(function (v) { return v === "" || v === null; });
    if (sh.getLastRow() === 0 || (sh.getLastRow() === 1 && empty)) {
      sh.getRange(1, 1, 1, body.headers.length).setValues([body.headers.map(String)]).setFontWeight("bold");
      sh.setFrozenRows(1);
      first = body.headers;
    }

    var idCol = first.indexOf("접수 ID") + 1;
    if (idCol > 0 && sh.getLastRow() > 1) {
      var found = sh.getRange(2, idCol, sh.getLastRow() - 1, 1).createTextFinder(String(body.id)).matchEntireCell(true).findNext();
      if (found) return json_({ ok: true, duplicate: true });
    }

    var headers = first.slice();
    body.headers.forEach(function (h) { if (headers.indexOf(h) < 0) { headers.push(h); sh.getRange(1, headers.length).setValue(h).setFontWeight("bold"); } });
    var val = function (h) { var i = body.headers.indexOf(h); return i < 0 ? "" : body.row[i]; };

    // 기존 고객 표시
    var note = existingCustomer_(ss, sh, headers, String(val("연락처") || ""));
    var out = headers.map(function (h) { return safe_(h === "기존 고객" ? note : val(h)); });
    sh.getRange(sh.getLastRow() + 1, 1, 1, out.length).setNumberFormat("@").setValues([out]);
    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, error: String(err && err.message || err) });
  } finally {
    try { lock.releaseLock(); } catch (x) {}
  }
}

/** 연락처로 기존 고객 찾기. 다른 탭은 읽기만 한다. */
function existingCustomer_(ss, target, headers, phone) {
  var d = phone.replace(/\D/g, "").replace(/^82/, "0");
  if (d.length < 9 || d.charAt(0) !== "0") return "";
  var notes = [];
  // 1) 이 탭에 같은 연락처
  var pc = headers.indexOf("연락처") + 1, tc = headers.indexOf("접수일시(KST)") + 1;
  if (pc > 0 && target.getLastRow() > 1) {
    var vals = target.getRange(2, 1, target.getLastRow() - 1, headers.length).getValues();
    var same = vals.filter(function (r) { return String(r[pc - 1]).replace(/\D/g, "") === d; });
    if (same.length) notes.push("랜딩 재신청 " + same.length + "회(최초 " + String(same[0][tc - 1] || "").slice(0, 10) + ")");
  }
  // 2) 다른 탭(메타 잠재고객 등): +8210…, 010-…, p:+8210… 형식 모두 찾기
  var rest = d.slice(1).split("").join("[- ]?");
  var re = "(\\+?82[- ]?|(^|[^0-9])0)" + rest + "$";
  ss.getSheets().forEach(function (s) {
    if (s.getName() === target.getName() || s.getLastRow() === 0) return;
    var hit = s.getRange(1, 1, s.getLastRow(), Math.max(s.getLastColumn(), 1)).createTextFinder(re).useRegularExpression(true).findNext();
    if (hit) notes.push("기존 잠재고객(" + s.getName() + ")");
  });
  return notes.join(" · ");
}

function doGet() { return json_({ ok: true, service: "brander-kr-sheet" }); }

function safe_(v) {
  var s = v === null || v === undefined ? "" : String(v);
  return /^[=+\-@\t\r]/.test(s) ? "'" + s : s;
}
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
