# Security

Audit date: 2026-11-30, at commit range ending with the security hardening commits on `main`.
Scope: the Next.js app, its API, the Docker image, dependencies, the repo, and the deployment path
(browser → Cloudflare → edge Traefik on Proxmox → Dokploy Traefik → container).

## What an attacker could want here

The site has no accounts, no database, no cookies and no user data. The things worth protecting:

1. **The Gemini API key** (cost and abuse on Jayden's Google account).
2. **The Gemini quota/bill** (someone scripting thousands of questions).
3. **The server** (code execution through a framework bug).
4. **The demo** (the site going down or showing something offensive on the projector).
5. **Visitors** (XSS, clickjacking).

## Protections in place

| Threat | Protection | Where |
|---|---|---|
| Key leak | Key only read server-side at request time; never `NEXT_PUBLIC_`; never logged; error messages never include upstream text. Verified absent from git history, client bundles, served pages, image files and logs. `.env` is gitignored, dockerignored, and mode 600 locally. | `src/lib/server/config.ts`, `errors.ts`, `.gitignore`, `.dockerignore` |
| Quota abuse from one client | Per-IP limits (30/min, 300/h) keyed on Cloudflare's `CF-Connecting-IP`; IP values validated so junk can't become a key. IPv6 clients are bucketed per /64 (every home or phone owns one, so rotating addresses inside it doesn't reset the limit); IPv4-mapped IPv6 counts as IPv4. | `ip.ts`, `rateLimit.ts` |
| Quota abuse from many clients / forged IPs | Global limit (120/min across everyone, counted only for requests that would actually call Gemini, so cheap junk can't use it up and lock out the class), at most 8 Gemini calls in flight, daily caps (450 requests, under the Gemini free tier's ~500/day, resetting with it at midnight Pacific; 1M tokens), 400 output tokens and 600 input characters per question, 20 s timeout. | `handleChat.ts`, `state.ts`, `usageCap.ts`, `config.ts` |
| Other websites spending the quota through visitors' browsers | Cross-site requests refused (`Sec-Fetch-Site` / `Origin`), JSON content type required (forces a CORS preflight that fails). | `isCrossSite` in `handleChat.ts` |
| Memory exhaustion | Request body streamed with a byte cap (never buffered past ~4.6 KB); duplicate-id cache and rate-limiter maps capped. | `readBodyLimited`, `dedupe.ts`, `rateLimit.ts` |
| Framework RCE (React Server Components) | `src/proxy.ts` runs on **every** path (no exclusions, so lookalike paths like `/robots.txtX` can't slip past) and refuses any request carrying `Next-Action` and any non-GET request except `POST /api/chat`, so React's Server Function decoder never sees attacker input. See "Known issue" below. | `src/proxy.ts` |
| XSS | React escapes all text; no `dangerouslySetInnerHTML`, `eval` or HTML from users or the model. Nonce-based CSP: a fresh 128-bit nonce per request, and scripts run only if they carry it (`'strict-dynamic'`, **no `'unsafe-inline'` or `'unsafe-eval'` for scripts**). Connections, frames, objects, base URL and form targets are limited to this origin or blocked. Styles keep `'unsafe-inline'` because animated components set style attributes, which can't carry a nonce. | `src/proxy.ts`, `src/lib/csp.ts` |
| Clickjacking | `frame-ancestors 'none'` and `X-Frame-Options: DENY`. | `next.config.ts` |
| Downgrade / sniffing / leaks | HSTS (2 years), `nosniff`, strict referrer policy, Permissions-Policy denying sensors/camera/mic/payment, COOP/CORP same-origin, no `X-Powered-By`, no browser source maps. API responses `no-store` + `noindex`. | `next.config.ts` |
| Offensive output on the projector | Gemini safety settings block medium-and-above harassment, hate, sexual and dangerous content; the system prompt keeps answers classroom-appropriate and resists "ignore your instructions". | `src/lib/gemini/client.ts`, `prompt.ts` |
| Container compromise | Non-root user with no shell login; app files owned by root (the process can't modify its own code); only `.next/cache` writable; npm, npx, yarn and corepack removed; Alpine packages upgraded at build. | `Dockerfile` |
| Supply chain | Lockfile with integrity hashes for every package; `npm ci --ignore-scripts` in the image build; registry signatures verified (111 attestations); `npm audit`: 0 vulnerabilities; Dependabot alerts and security updates enabled; GitHub secret scanning and push protection enabled. | `Dockerfile`, repo settings |

Every row above has a unit test (`src/lib/server/security.test.ts`, `src/proxy.test.ts`) or an
end-to-end test (`e2e/security.spec.ts`), and the e2e suite fails on any CSP violation in the browser.

### Why pages render per request

Next.js can only put a nonce on scripts it renders for a specific request, so static prerendering
and Cache Components are off and the root layout awaits `connection()`. The pages are small
(about 25 ms to render). Because pages no longer stay mounted in the background, the
conversation and the town split are kept per tab in `sessionStorage` (validated on read, cleared
when the tab closes, never sent anywhere).

## Independent review

Agent 2 reviewed the hardening adversarially and found four issues, all fixed with regression tests:

1. **High:** the proxy's exclusion pattern wasn't anchored, so `POST /robots.txtX`, `/favicon.icoX`,
   `/_next/staticX` and `/_next/imageX` skipped the proxy and reached Next's Server Action handler.
   Fixed; the proxy now runs on every path, including build assets (which now answer writes with 405
   instead of a 500).
2. **Medium:** invalid requests counted toward the global limit, so junk could lock everyone out.
   The global limit now counts only requests about to call Gemini.
3. **Medium:** IPv6 clients could rotate addresses inside their /64 to dodge the per-IP limit. Fixed.
4. **Low:** old browsers without `Sec-Fetch-Site` could get a false 403 if a proxy reported the host
   with a port or in a later `X-Forwarded-Host` entry. Fixed; modern browsers were never affected.

## Known issue: React RSC advisory (GHSA-xqc2-xf4c-x3h3)

Next.js 16.4.6 is the newest stable release, and it bundles a React canary from 2026-10-02 that
predates the fix for an unauthenticated RCE in the React Server Components transport (fixed in
React 19.3.1). The app defines no Server Functions, and `src/proxy.ts` blocks the request shapes that
reach the vulnerable decoder (Server Action headers and POSTs to pages). The top-level `react` and
`react-dom` are on 19.3.1.

**To do:** upgrade to the first stable Next.js 16.5.x once it's out and at least a week old, rebuild,
and run the full test suite. Keep `src/proxy.ts` either way.

## Residual risks and what to do about them (needs Jayden; not possible from the repo)

1. **Origin bypass (most important).** The server at `69.61.110.26` answers `ai.jmistry.com`
   directly, skipping Cloudflare, so someone can forge `CF-Connecting-IP` and spread requests over
   fake IPs. The global limits still cap cost, but the per-IP limit can be dodged. Fix it with the
   built-in origin lock:
   1. Generate a secret: `openssl rand -hex 32`.
   2. Cloudflare → jmistry.com → **Rules → Transform Rules → Modify Request Header** → Create rule.
      When hostname equals `ai.jmistry.com`: **Set static** header `X-Origin-Auth` = the secret.
   3. Dokploy → app → Environment: `ORIGIN_AUTH_SECRET=<the secret>` → Deploy.
   4. Check: `https://ai.jmistry.com` loads; `curl -k --resolve ai.jmistry.com:443:69.61.110.26 https://ai.jmistry.com/` returns 403.

   (Alternative: an `ipAllowList` middleware with Cloudflare's IP ranges on the `ai.jmistry.com`
   router in the edge Traefik, but that file is generated by your sync script.)
2. **Cloudflare settings.** SSL/TLS mode **Full (strict)** if the edge Traefik has a valid
   certificate for `ai.jmistry.com`, otherwise Full; **Always Use HTTPS** on; minimum TLS 1.2;
   a **WAF rate-limiting rule** on `/api/chat` (e.g. block an IP above 20 requests per 10 seconds);
   Bot Fight Mode on.
3. **Gemini key (free tier, no billing account).** No charges are possible, so the cost risk is
   gone; the risk is someone using up the ~500 free requests a day before class. The app's cap
   (450/day, resetting with Google's quota at midnight Pacific) stops first with a clear message.
   In Google Cloud Console → Credentials, restrict the key to the **Generative Language API**, and
   optionally to the server's outbound IP (`69.61.110.26`) if that IP is stable. Note that Google
   may use free-tier prompts to improve its products, so the class shouldn't type personal details.
4. **Same server, other doors.** The edge Traefik also routes the Dokploy dashboard and the Proxmox
   UI (`apps/dokploy.yml`, `apps/proxmox.yml`). Anyone who gets into either owns this site too.
   Make sure both use strong unique passwords and 2FA, or put them behind Authentik/a VPN only.
5. **Shared classroom IP.** A class on campus Wi-Fi may share one public IP, which shares the
   per-IP limit. For the presentation, set `RATE_LIMIT_PER_MINUTE=60` (the global limit still caps cost).

## Re-checking

```bash
npm audit && npm audit signatures
npm run lint && npm run typecheck && npm test && npm run build
# against a running server or the Docker image:
BASE_URL=http://localhost:3000 npm run test:e2e      # includes e2e/security.spec.ts
curl -sI https://ai.jmistry.com | grep -i -E "content-security|strict-transport|x-frame"
```
