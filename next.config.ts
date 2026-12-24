import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Media processing packages resolve native binaries/WASM at runtime; keep
  // them as Node server externals so Turbopack does not try to bundle them.
  serverExternalPackages: ["@ffprobe-installer/ffprobe", "ffmpeg-static", "heic-convert", "sharp"],
};

export default nextConfig;
