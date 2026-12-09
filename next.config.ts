import type { NextConfig } from "next";
import { getLegacyRedirects } from "./src/lib/redirects";

const nextConfig: NextConfig = {
  skipTrailingSlashRedirect: true,
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "media.ilindenche.net",
      },
      {
        protocol: "https",
        hostname: "**.r2.dev",
      },
    ],
  },
  async redirects() {
    return getLegacyRedirects();
  },
};

export default nextConfig;
