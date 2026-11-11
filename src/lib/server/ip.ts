/**
 * Client IP for rate limiting. The app runs behind Traefik (Dokploy), which
 * sets x-forwarded-for; the first entry is the original client.
 */
export function clientIp(headers: Headers): string {
  const xff = headers.get("x-forwarded-for");
  if (xff) {
    const first = xff.split(",")[0]?.trim();
    if (first) return first;
  }
  const real = headers.get("x-real-ip")?.trim();
  if (real) return real;
  return "unknown";
}
