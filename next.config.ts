import type { NextConfig } from "next";
import {
  readGroupSlugs,
  redirectMissingGroupsToTeam,
} from "./src/lib/group-redirects";
import { getImageRemotePatterns } from "./src/lib/media-url";
import {
  getEditorShortcutRedirects,
  getLegacyRedirects,
} from "./src/lib/redirects";

const RESPONSE_HEADERS = [
  // Same-origin framing stays allowed for the page preview in /admin.
  { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  skipTrailingSlashRedirect: true,
  // These pages are rendered again on the server (`revalidate`) and read content.
  outputFileTracingIncludes: {
    "/": ["./content/**/*"],
    "/sedmichno-menyu": ["./content/**/*"],
  },
  images: {
    remotePatterns: getImageRemotePatterns(),
    qualities: [75],
    // Every width of every photo counts towards the monthly quota at Vercel, so
    // only four of the default widths are used (their cached copies stay valid):
    //  384  thumbnails and event covers on ordinary screens (200-360 px)
    //  640  half-width thumbnails on phones (195 px x3), 440-550 px covers
    // 1200  full width on phones (360-400 px x3), 896 px covers, home page
    //       photos on phones (257 px x3) and sharp computer screens (340 px x2)
    // 1920  photo viewer on computers; originals are at most 1600 px
    // The purge steps in docs/CMS-GUIDE-BG.md name all four as test widths.
    deviceSizes: [640, 1200, 1920],
    imageSizes: [384],
  },
  async headers() {
    return [{ source: "/:path*", headers: RESPONSE_HEADERS }];
  },
  async redirects() {
    return [
      ...redirectMissingGroupsToTeam(getLegacyRedirects(), readGroupSlugs()),
      ...getEditorShortcutRedirects(),
    ];
  },
  async rewrites() {
    return [
      {
        source: "/admin",
        destination: "/admin/index.html",
      },
      {
        source: "/admin/",
        destination: "/admin/index.html",
      },
    ];
  },
};

export default nextConfig;
