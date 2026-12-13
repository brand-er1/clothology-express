// Meta CAPI の Lead イベント本体(純粋関数・単体テスト対象)
import { createHash } from "node:crypto";

const sha = (v: string) => createHash("sha256").update(v.trim().toLowerCase()).digest("hex");

export function buildLeadEvent(p: { eventId: string; email: string; phone?: string | null; fbp?: string | null; fbc?: string | null; ip?: string | null; userAgent?: string | null; url?: string | null; contentName: string; nowSec?: number }) {
  const phone = p.phone?.replace(/\D/g, "");
  const user_data: Record<string, unknown> = { em: [sha(p.email)], country: [sha("jp")] };
  if (phone) user_data.ph = [sha(phone.startsWith("0") ? "81" + phone.slice(1) : phone)];
  if (p.fbp) user_data.fbp = p.fbp;
  if (p.fbc) user_data.fbc = p.fbc;
  if (p.ip) user_data.client_ip_address = p.ip;
  if (p.userAgent) user_data.client_user_agent = p.userAgent;
  return {
    event_name: "Lead",
    event_time: p.nowSec ?? Math.floor(Date.now() / 1000),
    event_id: p.eventId,
    action_source: "website",
    event_source_url: p.url ?? undefined,
    user_data,
    custom_data: { content_name: p.contentName, currency: "JPY", value: 0 }
  };
}
