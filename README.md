# The Receipt: what AI costs

A two-part web app for the *AI for Humans* (ARTI 2130, Fall 2026) final project by Jayden Mistry.

1. **Ask (`/`).** A real Gemini chatbot. Every answer comes with a receipt for the electricity,
   water, and minerals behind it. The receipt is computed by the app, not by the chatbot. It keeps
   the API-reported token count, published reference figures, and our modelled estimates
   visibly separate, and it links each line to its sources.
2. **The town (`/town`).** A fictional Georgia town in 2046 shares 100 compute credits a day
   between its hospital, school, farms, and personal chatbot use. Demand is 160. You decide who
   gets what and watch what each group gains or loses.
3. **How we know (`/sources`).** The explainer, the estimation method with every factor and its
   derivation, and the sources.

## Deploy on Dokploy

The repo ships one production `Dockerfile` (Next.js standalone server, Node 24, non-root user).
No Compose file, database, or volume is needed.

1. **Create** → Application → Provider: GitHub → repo `jaydenmistry/ai-resource-simulator`, branch `main`.
2. **Build type:** Dockerfile (path `Dockerfile`, context `.`).
3. **Environment:** add `GEMINI_API_KEY=<your key>`. That's the only required variable. The
   optional variables are listed below.
4. **Domains:** add your domain, set **container port `3000`**, and enable HTTPS.
5. **Deploy.** The image has a `HEALTHCHECK` on `GET /api/health`.

| | |
|---|---|
| Container port | `3000` (override with `PORT`) |
| Health check | `GET /api/health` → `{"ok":true}` |
| Volumes | none |
| Required env | `GEMINI_API_KEY` |

### Environment variables

All of these are read at request time, so changing one only needs a restart, not a rebuild.

| Variable | Default | Purpose |
|---|---|---|
| `GEMINI_API_KEY` | (required) | Gemini API key. Stays server-side; never use a `NEXT_PUBLIC_` prefix. Without it the chat shows a clean error and offers a labeled example receipt. |
| `GEMINI_MODEL` | `gemini-3.5-flash-lite` | Model id (tested live 2026-11-28). |
| `MAX_INPUT_CHARS` | `600` | Max question length. |
| `MAX_OUTPUT_TOKENS` | `400` | Max answer length. |
| `GEMINI_TIMEOUT_MS` | `20000` | Upstream timeout. |
| `RATE_LIMIT_PER_MINUTE` | `30` | Per client IP. A classroom on campus Wi-Fi may share one IP. |
| `RATE_LIMIT_PER_HOUR` | `300` | Per client IP. |
| `GLOBAL_RATE_LIMIT_PER_MINUTE` | `120` | Across all visitors; caps spend even if per-IP limits are evaded. |
| `MAX_CONCURRENT_REQUESTS` | `8` | Gemini calls in flight at once. |
| `ORIGIN_AUTH_SECRET` | (off) | Optional origin lock: when set, requests must carry the same `X-Origin-Auth` header (added by a Cloudflare Transform Rule). See [docs/SECURITY.md](docs/SECURITY.md). |
| `DAILY_REQUEST_CAP` | `450` | Total live answers per day across everyone, resetting at midnight Pacific with Gemini's free-tier quota (about 500/day). Raise it only on a paid tier. |
| `DAILY_TOKEN_CAP` | `1000000` | Total tokens per day (Pacific) (`0` = off). |
| `DUPLICATE_TTL_MS` | `600000` | How long a submitted request id is remembered, to block double submits. |

Security model, protections and the remaining infrastructure steps: [docs/SECURITY.md](docs/SECURITY.md).

Limits and counters live in memory (one container) and reset when it restarts. Details:
[docs/CHAT.md](docs/CHAT.md).

### Run the image yourself

```bash
docker build -t ai-resource-simulator .
docker run --rm -p 3000:3000 -e GEMINI_API_KEY=... ai-resource-simulator
# or: docker run --rm -p 3000:3000 --env-file .env ai-resource-simulator
```

## Development

```bash
cp .env.example .env   # add your GEMINI_API_KEY (.env is gitignored)
npm ci
npm run dev            # http://localhost:3000
```

| Check | Command |
|---|---|
| Lint | `npm run lint` |
| Types | `npm run typecheck` |
| Unit tests (vitest) | `npm test` |
| Production build | `npm run build` |
| Browser flow (Playwright) | `BASE_URL=http://localhost:3000 npm run test:e2e` (`LIVE=1` adds the real-Gemini flow; `EXPECT_OUTAGE=1` runs the outage test against a server with no key) |

Playwright needs Chromium's system libraries (`npx playwright install --with-deps chromium`), or
run it in the official image:

```bash
docker run --rm --network host -e BASE_URL=http://127.0.0.1:3000 -v "$PWD":/repo -w /repo \
  mcr.microsoft.com/playwright:v1.65.1-noble npx playwright test
```

## How the project is organized

| Path | What |
|---|---|
| `src/lib/types.ts` | Shared contracts (receipt, chat API, sources) |
| `src/app/api/chat`, `src/lib/{gemini,server,receipt}`, `src/components/chat` | Live chat, guards, receipt computation and UI ([docs/CHAT.md](docs/CHAT.md)) |
| `src/lib/town`, `src/components/town` | Town scenario, budget model, and UI ([docs/TOWN.md](docs/TOWN.md)) |
| `src/content` | Methodology factors, sources, explainer ([docs/research/EVIDENCE.md](docs/research/EVIDENCE.md)) |
| `src/app/sources`, `src/components/shell` | "How we know" page, header, receipt-to-town bridge |
| `src/app/globals.css`, `src/lib/motion.ts`, `src/components/ui` | Design tokens, type scale, materials, spring presets and gesture math ([docs/REDESIGN.md](docs/REDESIGN.md)) |
| `e2e/` | Playwright browser tests (desktop 1440px and phone 360px) |

The project was built by four Claude Code sessions working from [docs/BRIEF.md](docs/BRIEF.md).
