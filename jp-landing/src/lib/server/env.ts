// サーバー専用の環境変数。クライアントコンポーネントから import しないこと。
import "server-only";

export const serverEnv = {
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
  serviceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY ?? "",
  metaPixelId: process.env.NEXT_PUBLIC_META_PIXEL_ID || "1216696009252721",
  metaCapiToken: process.env.META_CAPI_ACCESS_TOKEN ?? "",
  metaCapiTestCode: process.env.META_CAPI_TEST_EVENT_CODE ?? "",
  notifyWebhook: process.env.INQUIRY_NOTIFY_WEBHOOK_URL ?? "",
  resendKey: process.env.RESEND_API_KEY ?? "",
  notifyTo: process.env.INQUIRY_NOTIFY_EMAIL_TO ?? "",
  notifyFrom: process.env.INQUIRY_NOTIFY_EMAIL_FROM ?? "",
  ipSalt: process.env.IP_HASH_SALT ?? "",
  sheetWebhookUrl: process.env.GOOGLE_SHEET_WEBHOOK_URL ?? "",
  sheetWebhookSecret: process.env.GOOGLE_SHEET_WEBHOOK_SECRET ?? "",
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL ?? ""
};

export const isDbConfigured = () => Boolean(serverEnv.supabaseUrl && serverEnv.serviceRoleKey);
