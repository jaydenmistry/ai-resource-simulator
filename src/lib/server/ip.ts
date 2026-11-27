import { isIP } from "node:net";

/** Normalize a header value to a valid IP string, or null. Bounds length so junk can't become a key. */
function validIp(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const v = raw.trim().slice(0, 64).replace(/^\[|\]$/g, "");
  return isIP(v) ? v.toLowerCase() : null;
}

/**
 * Client IP for rate limiting.
 *
 * Production path: browser → Cloudflare → edge Traefik → Dokploy Traefik → app.
 * Traefik doesn't trust incoming X-Forwarded-For by default, so by the time a request
 * reaches the app, X-Forwarded-For only names the proxy in front of it (every visitor
 * would share one bucket). Cloudflare's CF-Connecting-IP passes through untouched and
 * names the real visitor, so it comes first.
 *
 * Someone who bypasses Cloudflare and talks to the origin directly can forge any of
 * these headers. That only lets them spread their own requests over fake buckets; the
 * global per-minute limit, the concurrency cap and the daily cap in handleChat still
 * bound total cost. Locking the origin to Cloudflare's IP ranges closes this (see
 * docs/SECURITY.md).
 */
export function clientIp(headers: Headers): string {
  const cf = validIp(headers.get("cf-connecting-ip"));
  if (cf) return cf;
  const first = validIp(headers.get("x-forwarded-for")?.split(",")[0]);
  if (first) return first;
  const real = validIp(headers.get("x-real-ip"));
  if (real) return real;
  return "unknown";
}
