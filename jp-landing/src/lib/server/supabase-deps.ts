import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { serverEnv } from "./env";
import type { SubmitDeps } from "./submit";

export { UPLOAD_BUCKET as BUCKET } from "@/lib/inquiry";
import { UPLOAD_BUCKET as BUCKET } from "@/lib/inquiry";
let client: SupabaseClient | null = null;
export const db = () => (client ??= createClient(serverEnv.supabaseUrl, serverEnv.serviceRoleKey, { auth: { persistSession: false, autoRefreshToken: false } }));

export const supabaseDeps: Omit<SubmitDeps, "afterSave"> = {
  async findIdByKey(key) {
    const { data, error } = await db().from("jp_inquiries").select("id").eq("submission_key", key).maybeSingle();
    if (error) throw error;
    return data?.id ?? null;
  },
  async countRecentByIp(ipHash, since) {
    const { count, error } = await db().from("jp_inquiries").select("id", { count: "exact", head: true }).eq("ip_hash", ipHash).gte("created_at", since);
    if (error) throw error;
    return count ?? 0;
  },
  async findRecentByEmail(email, since) {
    const { data, error } = await db().from("jp_inquiries").select("id").eq("email", email).gte("created_at", since).order("created_at", { ascending: false }).limit(1);
    if (error) throw error;
    return data?.[0]?.id ?? null;
  },
  async upload(path, bytes, type) {
    const { error } = await db().storage.from(BUCKET).upload(path, bytes, { contentType: type, upsert: false });
    if (error) throw error;
  },
  async removeUploads(paths) {
    if (paths.length) await db().storage.from(BUCKET).remove(paths);
  },
  async insert(row) {
    const { data, error } = await db().from("jp_inquiries").insert(row).select("id").single();
    if (error) {
      if (error.code === "23505") return { duplicate: true };   // submission_key の一意制約 (同時送信)
      throw error;
    }
    return { id: data.id as string };
  }
};

export async function markInquiry(id: string, patch: { capi_sent_at?: string; notified_at?: string }) {
  await db().from("jp_inquiries").update(patch).eq("id", id);
}
