/** Liveness probe for Docker/Dokploy. Owner: agent 1. Never reveals configuration values. */
export function GET() {
  return Response.json({ ok: true });
}
