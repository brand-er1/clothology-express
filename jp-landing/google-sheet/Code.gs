/**
 * BRAND-ER 일본 랜딩 → 구글 시트 「일본 고객」 연동 (Apps Script 웹 앱)
 *
 * 설치 (시트 주인 계정으로 한 번만):
 *  1. 시트에서 [확장 프로그램] → [Apps Script] → 이 파일 내용을 Code.gs 에 붙여넣고 저장
 *  2. 왼쪽 ⚙️ [프로젝트 설정] → [스크립트 속성] → 속성 추가
 *       이름: SHARED_SECRET   값: 길고 무작위한 문자열 (Vercel 의 GOOGLE_SHEET_WEBHOOK_SECRET 과 같은 값)
 *  3. [배포] → [새 배포] → 유형: 웹 앱 → 실행 계정: 나 / 액세스 권한: 모든 사용자 → 배포 → 권한 허용
 *  4. 나온 웹 앱 URL(…/exec)을 Vercel 의 GOOGLE_SHEET_WEBHOOK_URL 에 넣고 Redeploy
 *
 * 동작:
 *  - 비밀키가 맞는 요청만 받습니다. (URL 이 알려져도 비밀키 없이는 쓸 수 없음)
 *  - 1행이 비어 있으면 머리글을 씁니다. 기존 행은 지우거나 덮어쓰지 않고, 항상 맨 아래에 추가합니다.
 *  - 같은 접수 ID 가 이미 있으면 다시 추가하지 않습니다.
 *  - =, +, -, @ 로 시작하는 값은 수식으로 실행되지 않도록 앞에 ' 를 붙입니다.
 */
var SHEET_NAME = ""; // 비우면 첫 번째 시트(시트1)에 기록

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    var body = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    var secret = PropertiesService.getScriptProperties().getProperty("SHARED_SECRET");
    if (!secret || body.secret !== secret) return json_({ ok: false, error: "unauthorized" });
    if (!body.id || !Array.isArray(body.row) || !Array.isArray(body.headers)) return json_({ ok: false, error: "bad request" });

    lock.waitLock(20000);
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sh = SHEET_NAME ? ss.getSheetByName(SHEET_NAME) : ss.getSheets()[0];
    if (!sh) return json_({ ok: false, error: "sheet not found" });

    var lastCol = Math.max(sh.getLastColumn(), 1);
    var first = sh.getRange(1, 1, 1, lastCol).getValues()[0];
    var empty = first.every(function (v) { return v === "" || v === null; });
    if (sh.getLastRow() === 0 || (sh.getLastRow() === 1 && empty)) {
      sh.getRange(1, 1, 1, body.headers.length).setValues([body.headers.map(String)]).setFontWeight("bold");
      sh.setFrozenRows(1);
      first = body.headers;
    }

    // 접수 ID 열 찾기 → 중복 확인
    var idCol = first.indexOf("접수 ID") + 1;
    if (idCol > 0 && sh.getLastRow() > 1) {
      var found = sh.getRange(2, idCol, sh.getLastRow() - 1, 1).createTextFinder(String(body.id)).matchEntireCell(true).findNext();
      if (found) return json_({ ok: true, duplicate: true });
    }

    // 머리글 이름 기준으로 값 배치 (열 순서를 사람이 바꿔도 맞게 들어가도록). 없는 머리글은 오른쪽 끝에 추가
    var headers = first.slice();
    body.headers.forEach(function (h) { if (headers.indexOf(h) < 0) { headers.push(h); sh.getRange(1, headers.length).setValue(h).setFontWeight("bold"); } });
    var out = headers.map(function (h) {
      var i = body.headers.indexOf(h);
      return i < 0 ? "" : safe_(body.row[i]);
    });
    // 전화번호 앞의 0 이나 날짜처럼 보이는 값이 바뀌지 않도록 일반 텍스트로 기록
    sh.getRange(sh.getLastRow() + 1, 1, 1, out.length).setNumberFormat("@").setValues([out]);
    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, error: String(err && err.message || err) });
  } finally {
    try { lock.releaseLock(); } catch (x) {}
  }
}

function doGet() { return json_({ ok: true, service: "brander-jp-sheet" }); }

function safe_(v) {
  var s = v === null || v === undefined ? "" : String(v);
  return /^[=+\-@\t\r]/.test(s) ? "'" + s : s;
}
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
