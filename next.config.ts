import type { NextConfig } from "next";
import { securityHeaders } from "./security-headers";

const nextConfig: NextConfig = {
  // The end-to-end build has other addresses compiled in, so it lives apart.
  distDir: process.env.NEXT_DIST_DIR ?? ".next",
  // A full import of 5000 positions is about 3 MB. Vercel itself stops at 4.5 MB.
  experimental: { serverActions: { bodySizeLimit: "4mb" } },
  // The exchanges had a page each before they became one filtered list.
  async redirects() {
    return [
      { source: "/binance-log", destination: "/trade-log?source=BINANCE_FUTURES", permanent: false },
      { source: "/okx-log", destination: "/trade-log?source=OKX", permanent: false },
    ];
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: securityHeaders({
          supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL,
          isDev: process.env.NODE_ENV === "development",
        }),
      },
    ];
  },
};

export default nextConfig;
