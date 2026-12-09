import { NextResponse, type NextRequest } from "next/server";
import { resolveLegacyQueryStripRedirect } from "@/lib/redirects";

/**
 * Strips legacy `?cf=` query parameters on `/kontakti` and `/kontakti/`
 * with a direct 1-hop HTTP 301 redirect to `/kontakti`.
 *
 * Scoped strictly to `/kontakti` via `config.matcher` so no other routes
 * invoke middleware.
 */
export function middleware(request: NextRequest) {
  const redirect = resolveLegacyQueryStripRedirect(
    request.nextUrl.pathname,
    request.nextUrl.searchParams
  );

  if (redirect) {
    const target = new URL(redirect.destination, request.url);
    return NextResponse.redirect(target, redirect.statusCode);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/kontakti", "/kontakti/"],
};
