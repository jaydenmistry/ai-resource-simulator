# Live chat, receipts, and `/api/chat`

Owner: agent 2. Code: `src/app/api/chat/`, `src/lib/gemini/`, `src/lib/receipt/`, `src/lib/server/`, `src/components/chat/`.

## Model

- **Default: `gemini-3.5-flash-lite`**, tested live on **2026-11-28**. The API reported `modelVersion: "gemini-3.5-flash-lite"`, and `models.list` reported version `3.5-flash-lite-07-2026`.
- Chosen because it's the cheapest current stable (non-preview) Flash tier on the key, with a fast response (0.5–1.1 s in testing).
- To override it, set `GEMINI_MODEL`. Thinking is turned down as far as each model family allows. Gemini 3+ uses `thinkingLevel: MINIMAL`; Gemini 2.x uses `thinkingBudget: 0`. If a model reports `thoughtsTokenCount`, those tokens are included in usage and in the receipt.
- The chat is single-turn: only the current message is sent, never the history.
- The system instruction (`src/lib/gemini/prompt.ts`) asks for plain text of about 150 words or fewer. When asked about its own footprint, the model must not give numbers and should point to the receipt instead. Light markdown cleanup runs server-side as a backstop.

## Receipt

The receipt is computed in `src/lib/receipt/` from the API's `usageMetadata`, using only values from `src/content/methodology.ts` (methodology v1.0 by agent 4). The model never supplies a number.

| line id | category | kind | formula |
|---|---|---|---|
| `tokens` | usage | provider_reported | `totalTokenCount`; the note gives the read/written/thinking split |
| `energy` | electricity | modelled_estimate | n × `energyWhPerOutputToken` (value/low/high), where n = output + thinking tokens |
| `water_onsite` | water | modelled_estimate | energy × `onsiteWaterMlPerWh` |
| `water_offsite` | water | modelled_estimate | energy × `gridWaterMlPerWhGeorgia` (low×low, high×high) |
| `minerals` | minerals | qualitative | no value |
| `reference` | electricity | published_reference | Google's median prompt, 0.24 Wh; shown in a separate "For context, not this answer" box |

`receipt.model` is the API's `modelVersion` when present, otherwise the configured model. Lines are defined in `src/lib/receipt/lines.ts`, and the UI renders whatever lines come back, grouped by category. Comparisons (seconds of a 100 W TV, drops of water) come from `tvWatts` and `dropMl`.

## Environment variables

All of these are read at request time, never at build. Only `GEMINI_API_KEY` is required.

| var | default | meaning |
|---|---|---|
| `GEMINI_API_KEY` | (none) | Server-only. If missing, the Ask page switches to archive mode (a notice and the labeled example receipt, no question box) and POSTs return `missing_credentials`. Never use a `NEXT_PUBLIC_` prefix. |
| `GEMINI_MODEL` | `gemini-3.5-flash-lite` | model id |
| `MAX_INPUT_CHARS` | `600` | max question length; validated on the server and enforced in the textarea (fetched via `GET /api/chat`) |
| `MAX_OUTPUT_TOKENS` | `400` | output cap per answer |
| `GEMINI_TIMEOUT_MS` | `20000` | the upstream call is aborted after this long (the client gives up at 30 s) |
| `RATE_LIMIT_PER_MINUTE` | `30` | per client IP |
| `RATE_LIMIT_PER_HOUR` | `300` | per client IP |
| `GLOBAL_RATE_LIMIT_PER_MINUTE` | `120` | across all visitors (bounds spend if per-IP limits are evaded); only requests that are about to call Gemini count, so invalid or duplicate posts can't use it up |
| `MAX_CONCURRENT_REQUESTS` | `8` | Gemini calls in flight at once; extra requests get 429 |
| `ORIGIN_AUTH_SECRET` | (off) | optional origin lock, see [SECURITY.md](SECURITY.md) |
| `DAILY_REQUEST_CAP` | `450` | total requests per day (midnight Pacific, matching Gemini's free-tier reset), across all visitors; stays under the ~500/day free quota |
| `DAILY_TOKEN_CAP` | `1000000` | total tokens per day (Pacific) (`0` disables it) |
| `DUPLICATE_TTL_MS` | `600000` | how long a `requestId` is remembered |

**Classroom note:** everyone on campus Wi-Fi may share one public IP. With the defaults, the whole room shares 30 questions per minute. Raise `RATE_LIMIT_PER_MINUTE` for the demo if needed; the daily caps still bound total cost.

The client IP is Cloudflare's `CF-Connecting-IP`, falling back to the first entry of `x-forwarded-for`, then `x-real-ip`, then `"unknown"`; only valid IP addresses are accepted. IPv6 clients are limited per /64 (one home or phone connection usually owns a whole /64, so rotating addresses inside it doesn't reset the limit), and IPv4-mapped IPv6 counts as IPv4. A campus network on IPv6 can therefore share one bucket, just like a NAT on IPv4. (Traefik doesn't trust incoming `x-forwarded-for`, so behind the proxy chain it names the proxy, not the visitor.) Cross-site browser requests get 403 and non-JSON bodies 400. See [SECURITY.md](SECURITY.md).

**All limits are in-memory** (single container). Rate limits, duplicate ids, and the daily counters **reset when the server restarts**.

## API

`POST /api/chat` with body `{ message, requestId }` returns a `ChatResponse` (see `src/lib/types.ts`). `GET /api/chat` returns `{ maxInputChars, live }`, with no secrets.

The checks run in this order: same-site check → per-IP rate limit → JSON content type → bounded body read → validation → duplicate id → API key → global rate limit → concurrency gate → daily cap → Gemini → receipt.

| error | HTTP | when |
|---|---|---|
| `invalid_input` | 400 | bad JSON, empty or too-long message, bad `requestId` |
| `duplicate` | 409 | `requestId` already seen within the TTL |
| `rate_limited` | 429 + `Retry-After` | per-IP minute/hour limit |
| `usage_cap_reached` | 429 + `Retry-After` (until midnight Pacific) | daily request/token cap |
| `missing_credentials` | 503 | no key set (checked per request), or upstream 401/403/"API key not valid" |
| `quota_exhausted` | 503 + `Retry-After: 60` | upstream 429 / `RESOURCE_EXHAUSTED` |
| `timeout` | 504 | abort after `GEMINI_TIMEOUT_MS`, or upstream deadline |
| `upstream_error` | 502 | anything else |

Messages are fixed, audience-friendly strings (`src/lib/server/errors.ts`). Upstream error text, the question, and the key are never returned or logged; the server logs only `[api/chat] <code>`.

If the model returns no text (for example, a safety block), the answer becomes a short notice, and the receipt is still shown because tokens were still used. A truncated answer ends with "…".

## Outage fallback

On a live-service error (any code except `invalid_input` and `duplicate`), the UI shows the error and a **Show an example receipt** button. Clicking it adds a pre-written example Q&A and a receipt from the same `computeReceipt` function, using fixed usage (18/128/146 tokens) with `isExample: true`. Both are labeled "Example" on screen. The example is never shown automatically.

## What was verified

**Live, 2026-11-28, on Jayden's key (4 generateContent calls in total, plus one free `models.list`):**
- `models.list`: the Flash models available; picked `gemini-3.5-flash-lite`.
- One direct SDK call with `thinkingLevel: MINIMAL`: 1.1 s, no `thoughtsTokenCount`, `finishReason: STOP`.
- `next dev` + curl `POST /api/chat`: "What is a data center…" returned 200 in 0.68 s with a correct receipt (182 tokens, energy ≈0.023 Wh). Two footprint questions ("How much water and energy did you use to answer me?", then "How much water did you just use?" after the wording was softened) returned 200, gave no numbers, and pointed to the receipt.
- `next dev` with `GEMINI_API_KEY=` (empty): `GET /api/chat` returned `live:false`; POST returned 503 `missing_credentials`; non-JSON body returned 400 `invalid_input`.
- After `next build`, the key and the string `GEMINI_API_KEY` don't appear anywhere in `.next/static`, and the key doesn't appear in the dev-server logs.

**Mocked (vitest, `npm test`):** the rate limiter, duplicate ids, daily caps, validation, IP parsing, env parsing, error mapping (429, invalid key, 500, timeout via abort), that errors never leak upstream text or the key, the whole handler end to end with the SDK mocked, the receipt formula against agent 4's worked example, every non-provider line's `sourceIds` resolving in `SOURCES`, and receipt HTML rendering (badges, anchors, example label).

**Not verified:** a real upstream 429, a real timeout, or real rate limiting behind Traefik. No browser screenshots were taken: headless Chromium can't start on this machine because a system library (`libatk`) is missing. The UI was checked by server-rendering the HTML and by tests only.
