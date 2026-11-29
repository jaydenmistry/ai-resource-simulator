import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Request filter in front of every page and API route. See docs/SECURITY.md.
 *
 * This app has no Server Functions (no "use server"), so nothing legitimate ever
 * POSTs to a page or sends Next's Server Action headers. Refusing those requests here
 * keeps React's Server Function decoder from ever seeing an attacker's payload. That
 * matters while Next.js 16.4.6 still bundles a React build without the fix for
 * GHSA-xqc2-xf4c-x3h3 (unauthenticated RCE in the RSC transport).
 */
const ALLOWED_POST = new Set(["/api/chat"]);
const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/**
 * Optional origin lock. When ORIGIN_AUTH_SECRET is set, every request must carry the same
 * value in X-Origin-Auth, which a Cloudflare Transform Rule adds. Requests that skip
 * Cloudflare and hit the server's IP directly then get 403, so CF-Connecting-IP (used for
 * rate limits) can't be forged. /api/health stays open for the container health check.
 */
function originAllowed(request: NextRequest): boolean {
  const secret = process.env.ORIGIN_AUTH_SECRET?.trim();
  if (!secret) return true;
  if (request.nextUrl.pathname === "/api/health") return true;
  const got = Buffer.from(request.headers.get("x-origin-auth") ?? "");
  const want = Buffer.from(secret);
  return got.length === want.length && timingSafeEqual(got, want);
}

export function proxy(request: NextRequest) {
  if (!originAllowed(request)) {
    return new NextResponse(null, { status: 403 });
  }
  if (request.headers.has("next-action")) {
    return new NextResponse(null, { status: 403 });
  }
  const { pathname } = request.nextUrl;
  if (SAFE_METHODS.has(request.method)) return NextResponse.next();
  if (request.method === "POST" && ALLOWED_POST.has(pathname)) return NextResponse.next();
  return new NextResponse(null, { status: 405, headers: { Allow: "GET, HEAD" } });
}

export const config = {
  // Everything except hashed build assets. The trailing slash matters: an unanchored prefix
  // like "_next/static" or "robots.txt" also skipped "/_next/staticX" and "/robots.txtX",
  // which fall through to the not-found page where Next will decode a Server Action.
  matcher: ["/((?!_next/static/).*)"],
};
