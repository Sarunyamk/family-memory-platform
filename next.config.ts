import type { NextConfig } from "next";
import { buildSecurityHeaders } from "./src/lib/security/security-headers";

const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Media processing packages resolve native binaries/WASM at runtime; keep
  // them as Node server externals so Turbopack does not try to bundle them.
  serverExternalPackages: ["@ffprobe-installer/ffprobe", "ffmpeg-static", "heic-convert", "sharp"],
  async headers() {
    return [
      {
        source: "/:path*",
        headers: buildSecurityHeaders({
          isDev: process.env.NODE_ENV === "development",
          isHttps: appUrl.startsWith("https://"),
          realtimeWorkerUrl: process.env.REALTIME_WORKER_URL,
          appUrl,
          includeContentSecurityPolicy: false,
        }),
      },
    ];
  },
};

export default nextConfig;
