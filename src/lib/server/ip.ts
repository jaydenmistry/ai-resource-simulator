import { isIP } from "node:net";

/** Expand an IPv6 address to its 8 hextets (handles "::" and a trailing dotted IPv4). */
function ipv6Hextets(v: string): number[] | null {
  let addr = v.toLowerCase().split("%")[0];
  const v4 = addr.match(/(\d+\.\d+\.\d+\.\d+)$/);
  if (v4) {
    const o = v4[1].split(".").map(Number);
    addr = addr.slice(0, -v4[1].length) + ((o[0] << 8) | o[1]).toString(16) + ":" + ((o[2] << 8) | o[3]).toString(16);
  }
  const [head, tail] = addr.split("::");
  const h = head ? head.split(":") : [];
  const t = tail !== undefined && tail !== "" ? tail.split(":") : [];
  const fill = addr.includes("::") ? 8 - h.length - t.length : 0;
  const parts = [...h, ...Array(fill).fill("0"), ...t].map((x) => parseInt(x, 16));
  return parts.length === 8 && parts.every((x) => Number.isInteger(x) && x >= 0 && x <= 0xffff) ? parts : null;
}

/**
 * Rate-limit key for an address. IPv6 is bucketed by /64: one home or phone connection
 * normally owns a whole /64, so keying on the full address would let anyone dodge the
 * per-IP limit by rotating the low 64 bits. IPv4-mapped IPv6 becomes plain IPv4.
 */
export function ipKey(ip: string): string {
  if (isIP(ip) !== 6) return ip;
  const h = ipv6Hextets(ip);
  if (!h) return ip;
  if (h.slice(0, 5).every((x) => x === 0) && h[5] === 0xffff) {
    return `${h[6] >> 8}.${h[6] & 255}.${h[7] >> 8}.${h[7] & 255}`;
  }
  return `${h.slice(0, 4).map((x) => x.toString(16)).join(":")}::/64`;
}

/** Normalize a header value to a valid IP key, or null. Bounds length so junk can't become a key. */
function validIp(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const v = raw.trim().slice(0, 64).replace(/^\[|\]$/g, "");
  return isIP(v) ? ipKey(v.toLowerCase()) : null;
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
