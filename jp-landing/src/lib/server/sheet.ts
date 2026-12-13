// 새 문의를 구글 시트(Apps Script 웹 앱)로 보낸다. URL·비밀키가 없으면 아무것도 하지 않는다.
import "server-only";
import { serverEnv } from "./env";
import { buildSheetRow, sheetHeaders } from "./sheet-row.ts";

export type SheetResult = { ok: boolean; duplicate?: boolean; error?: string };

/** 실패 이유를 사람이 읽을 수 있는 말로 바꾼다 (관리자 화면의 연결 확인용) */
function explain(status: number, text: string, data: { ok?: boolean; error?: string } | null): string {
  if (data?.error === "unauthorized") return "비밀키가 맞지 않습니다. Apps Script 의 SHARED_SECRET 과 Vercel 의 GOOGLE_SHEET_WEBHOOK_SECRET 이 같은 값인지 확인하세요.";
  if (data?.error) return `Apps Script 오류: ${data.error}`;
  if (/<html|<!doctype/i.test(text)) {
    if (/accounts\.google\.com|signin|로그인|Sign in/i.test(text)) return "구글 로그인 페이지가 돌아왔습니다. 웹 앱 배포의 「액세스 권한」을 「모든 사용자」로 바꿔 새 버전으로 다시 배포하세요.";
    if (/doPost|스크립트 함수를 찾을 수 없음|Script function not found/i.test(text)) return "웹 앱에 doPost 함수가 없습니다. Code.gs 를 저장한 뒤 「새 버전」으로 다시 배포하세요.";
    return `Apps Script 가 JSON 대신 웹 페이지를 돌려줬습니다(HTTP ${status}). 웹 앱 URL(…/exec)이 맞는지, 「새 배포 → 웹 앱」으로 배포했는지 확인하세요.`;
  }
  if (status === 404) return "웹 앱 URL 을 찾을 수 없습니다(404). URL 끝이 /exec 인지 확인하세요.";
  return `알 수 없는 응답 (HTTP ${status}): ${text.slice(0, 200)}`;
}

export function sheetConfigured() {
  return { url: Boolean(serverEnv.sheetWebhookUrl), secret: Boolean(serverEnv.sheetWebhookSecret) };
}

export async function postRowToSheet(row: Record<string, unknown>, id: string, at = new Date()): Promise<SheetResult> {
  if (!serverEnv.sheetWebhookUrl || !serverEnv.sheetWebhookSecret) return { ok: false, error: "Vercel 환경변수 GOOGLE_SHEET_WEBHOOK_URL / GOOGLE_SHEET_WEBHOOK_SECRET 이 설정되지 않았습니다(설정 후 Redeploy 필요)." };
  const u = (() => { try { return new URL(serverEnv.sheetWebhookUrl); } catch { return null; } })();
  if (!u || (/google\.com$/.test(u.hostname) && !/^\/macros\/s\/[^/]+\/exec$/.test(u.pathname)))
    return { ok: false, error: "GOOGLE_SHEET_WEBHOOK_URL 형식이 다릅니다. https://script.google.com/macros/s/…/exec 형태의 「웹 앱 URL」이어야 합니다(편집기 주소·라이브러리 URL 아님)." };
  let res: Response;
  try {
    res = await fetch(serverEnv.sheetWebhookUrl, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ secret: serverEnv.sheetWebhookSecret, id, headers: sheetHeaders(), row: buildSheetRow(row, id, at) }),
      redirect: "follow"
    });
  } catch (e) {
    return { ok: false, error: `웹 앱에 접속하지 못했습니다: ${String((e as Error).message ?? e)}` };
  }
  const text = await res.text().catch(() => "");
  let data: { ok?: boolean; duplicate?: boolean; error?: string } | null = null;
  try { data = JSON.parse(text); } catch { /* HTML 등 */ }
  if (res.ok && data?.ok) return { ok: true, duplicate: Boolean(data.duplicate) };
  const error = explain(res.status, text, data);
  console.error("sheet append failed:", error);
  return { ok: false, error };
}

/** 새 문의 저장 직후 호출 */
export async function appendToSheet(row: Record<string, unknown>, id: string, at = new Date()): Promise<boolean> {
  if (!serverEnv.sheetWebhookUrl || !serverEnv.sheetWebhookSecret) return false;
  return (await postRowToSheet(row, id, at)).ok;
}
