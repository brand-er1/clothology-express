// Meta Conversions API: ブラウザの Pixel と同じ event_id で Lead を送り、Meta 側で重複排除させる。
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
