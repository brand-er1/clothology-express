import QRCode from "qrcode";
import { siteConfig } from "@/lib/config";

/** LINE 公式アカウント URL から QR コードを生成(サーバーで SVG 化)。URL 未設定なら表示しない。 */
export async function LineQr({ size = 140 }: { size?: number }) {
  if (!siteConfig.lineUrl) return null;
  const svg = await QRCode.toString(siteConfig.lineUrl, { type: "svg", margin: 0, errorCorrectionLevel: "M", color: { dark: "#141112", light: "#ffffff" } });
  return <div role="img" aria-label="BRAND-ER 公式LINEの友だち追加QRコード" style={{ width: size, height: size }} dangerouslySetInnerHTML={{ __html: svg }} />;
}
