import type { NextConfig } from "next";
import {
  readGroupSlugs,
  redirectMissingGroupsToTeam,
} from "./src/lib/group-redirects";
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
  // Photos load as they were uploaded (at most 1600 px): the Hobby plan at Vercel
  // allows 5,000 resized copies a month for all of its sites together, and
  // /_next/image answers 402 after that. `sizes` on images has no effect now.
  images: { unoptimized: true },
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
