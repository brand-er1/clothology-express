import type { NextConfig } from "next";
import path from "node:path";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" }
];

const nextConfig: NextConfig = {
  distDir: process.env.NEXT_DIST_DIR || ".next", // e2e テスト用ビルドを分けるため
  outputFileTracingRoot: path.join(__dirname),
  eslint: { ignoreDuringBuilds: true }, // 親リポジトリ(Vite)の ESLint 設定を読み込ませない。型チェックは tsc で実施
  poweredByHeader: false,
  images: { formats: ["image/avif", "image/webp"], deviceSizes: [390, 640, 828, 1080, 1440, 1920] },
  async rewrites() {
    return {
      beforeFiles: [{
      source: "/",
      has: [{ type: "host" as const, value: "brander-us[.]vercel[.]app" }],
      destination: "/us.html"
    }],
      afterFiles: [],
      fallback: []
    };
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      { source: "/admin/:path*", headers: [{ key: "X-Frame-Options", value: "DENY" }, { key: "X-Robots-Tag", value: "noindex, nofollow" }, { key: "Cache-Control", value: "no-store" }] },
      { source: "/admin", headers: [{ key: "X-Frame-Options", value: "DENY" }, { key: "X-Robots-Tag", value: "noindex, nofollow" }, { key: "Cache-Control", value: "no-store" }] }
    ];
  }
};

export default nextConfig;
