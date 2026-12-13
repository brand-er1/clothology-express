// Meta 전환 API: 브라우저 픽셀과 같은 event_id로 Lead를 보내 Meta에서 중복을 제거하게 한다.
import "server-only";
import { serverEnv } from "./env";

export { buildLeadEvent } from "./capi-event.ts";
import type { buildLeadEvent } from "./capi-event.ts";

export async function sendLeadToCapi(event: ReturnType<typeof buildLeadEvent>): Promise<boolean> {
  if (!serverEnv.metaPixelId || !serverEnv.metaCapiToken) return false;
  const body: Record<string, unknown> = { data: [event] };
  if (serverEnv.metaCapiTestCode) body.test_event_code = serverEnv.metaCapiTestCode;
  const res = await fetch(`${process.env.META_GRAPH_BASE || "https://graph.facebook.com"}/v21.0/${serverEnv.metaPixelId}/events?access_token=${encodeURIComponent(serverEnv.metaCapiToken)}`, {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body)
  });
  if (!res.ok) console.error("CAPI error", res.status, await res.text().catch(() => ""));
  return res.ok;
}
