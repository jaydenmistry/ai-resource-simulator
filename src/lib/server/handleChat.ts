/**
 * POST /api/chat logic, kept out of the route file so it can be tested.
 * Order: same-site check → per-IP rate limit → content type → bounded body read →
 * validate → duplicate → credentials → global rate limit → concurrency gate →
 * daily cap → Gemini → receipt. See docs/SECURITY.md.
 */
import type { ChatResponse } from "@/lib/types";
import { generateAnswer } from "@/lib/gemini/client";
import { GeminiCallError } from "@/lib/gemini/errors";
import { computeReceipt } from "@/lib/receipt/compute";
import { readConfig } from "./config";
import { errorResponse } from "./errors";
import { clientIp } from "./ip";
import { guardsFor } from "./state";
import { validateChatRequest } from "./validate";

/**
 * Reject requests a browser sends on behalf of another website, so a third-party page
 * can't make its visitors spend this app's Gemini quota. Browsers always send
 * Sec-Fetch-Site and/or Origin on cross-site POSTs; non-browser clients send neither
 * and are still covered by the rate limits.
 */
export function isCrossSite(headers: Headers): boolean {
  const site = headers.get("sec-fetch-site");
  // Browsers set Sec-Fetch-Site themselves and pages can't forge it, so when present it decides.
  if (site) return site !== "same-origin" && site !== "none";
  const origin = headers.get("origin");
  if (!origin) return false;
  if (origin === "null") return true;
  let originHost: string;
  try {
    originHost = new URL(origin).host;
  } catch {
    return true;
  }
  // Fallback for browsers without Sec-Fetch-Site. Behind Cloudflare and two Traefiks the public
  // host may show up in Host or anywhere in X-Forwarded-Host, sometimes with a default port, so
  // accept a match on any of them. (Only browsers send Origin honestly anyway; other clients can
  // omit it, so being generous here costs nothing.)
  const candidates = [...(headers.get("x-forwarded-host") ?? "").split(","), headers.get("host") ?? ""];
  return !candidates.some((h) => sameHost(h, originHost));
}

/** Compare host[:port] values, treating :80 and :443 as no port. */
function sameHost(a: string, b: string): boolean {
  const norm = (h: string) => h.trim().toLowerCase().replace(/:(80|443)$/, "");
  return norm(a) !== "" && norm(a) === norm(b);
}

/** Read at most `maxBytes` of the body; null if it's larger. Never buffers an oversized body. */
export async function readBodyLimited(request: Request, maxBytes: number): Promise<string | null> {
  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > maxBytes) return null;
  if (!request.body) return "";
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel().catch(() => {});
        return null;
      }
      chunks.push(value);
    }
  } catch {
    return null;
  }
  const buf = new Uint8Array(total);
  let off = 0;
  for (const c of chunks) {
    buf.set(c, off);
    off += c.byteLength;
  }
  return new TextDecoder("utf-8", { fatal: false }).decode(buf);
}

export async function handleChat(request: Request, env: NodeJS.ProcessEnv = process.env): Promise<Response> {
  const config = readConfig(env);
  const { limiter, global, dedupe, cap, gate } = guardsFor(config);

  if (isCrossSite(request.headers)) return errorResponse("forbidden");

  const rate = limiter.hit(clientIp(request.headers));
  if (!rate.ok) return errorResponse("rate_limited", { retryAfter: rate.retryAfter });

  // JSON only: also forces a CORS preflight for any cross-origin script, which fails (no CORS headers).
  const type = request.headers.get("content-type") ?? "";
  if (!/^application\/json\s*(;|$)/i.test(type)) return errorResponse("invalid_input");

  // Bound the body before parsing (message + id + JSON overhead, in bytes; UTF-8 is up to 4 bytes/char).
  const tooLong = `Please keep your question under ${config.maxInputChars} characters.`;
  const raw = await readBodyLimited(request, config.maxInputChars * 6 + 1024);
  if (raw === null) return errorResponse("invalid_input", { message: tooLong });
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return errorResponse("invalid_input");
  }
  const v = validateChatRequest(body, config.maxInputChars);
  if (!v.ok) return errorResponse("invalid_input", { message: v.message });

  if (dedupe.isDuplicate(v.value.requestId)) return errorResponse("duplicate");

  if (!config.apiKey) return errorResponse("missing_credentials");

  // The global limit bounds Gemini spend, so only requests that will call Gemini count toward it.
  // (Counting junk here would let a few clients lock everyone out with cheap invalid posts.)
  const all = global.hit("all");
  if (!all.ok) return errorResponse("rate_limited", { retryAfter: all.retryAfter });

  if (!gate.tryAcquire()) return errorResponse("rate_limited", { retryAfter: 5 });
  try {
    const slot = cap.reserve();
    if (!slot.ok) return errorResponse("usage_cap_reached", { retryAfter: slot.retryAfter });

    const result = await generateAnswer({
      apiKey: config.apiKey,
      model: config.model,
      message: v.value.message,
      maxOutputTokens: config.maxOutputTokens,
      timeoutMs: config.timeoutMs,
    });
    if (result.usage) cap.addTokens(result.usage.totalTokens);
    const receipt = computeReceipt({ usage: result.usage, model: result.modelVersion || config.model });
    const res: ChatResponse = { ok: true, answer: result.answer, receipt };
    return Response.json(res, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    const code = err instanceof GeminiCallError ? err.code : "upstream_error";
    // Log the code only: never the upstream message, the question, or the key.
    console.warn(`[api/chat] ${code}`);
    return errorResponse(code, code === "quota_exhausted" ? { retryAfter: 60 } : {});
  } finally {
    gate.release();
  }
}

/** GET /api/chat: public limits the client needs (no secrets). */
export function chatLimits(env: NodeJS.ProcessEnv = process.env) {
  const c = readConfig(env);
  return { maxInputChars: c.maxInputChars, live: Boolean(c.apiKey) };
}
