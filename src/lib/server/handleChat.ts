/**
 * POST /api/chat logic, kept out of the route file so it can be tested.
 * Order: rate limit → validate → duplicate → credentials → daily cap → Gemini → receipt.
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

export async function handleChat(request: Request, env: NodeJS.ProcessEnv = process.env): Promise<Response> {
  const config = readConfig(env);
  const { limiter, dedupe, cap } = guardsFor(config);

  const rate = limiter.hit(clientIp(request.headers));
  if (!rate.ok) return errorResponse("rate_limited", { retryAfter: rate.retryAfter });

  // Bound the body before parsing (message + id + JSON overhead).
  const maxBody = config.maxInputChars * 6 + 1024;
  if (Number(request.headers.get("content-length") ?? 0) > maxBody) {
    return errorResponse("invalid_input", { message: `Please keep your question under ${config.maxInputChars} characters.` });
  }
  const raw = await request.text().catch(() => "");
  if (raw.length > maxBody) {
    return errorResponse("invalid_input", { message: `Please keep your question under ${config.maxInputChars} characters.` });
  }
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

  const slot = cap.reserve();
  if (!slot.ok) return errorResponse("usage_cap_reached", { retryAfter: slot.retryAfter });

  try {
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
  }
}

/** GET /api/chat: public limits the client needs (no secrets). */
export function chatLimits(env: NodeJS.ProcessEnv = process.env) {
  const c = readConfig(env);
  return { maxInputChars: c.maxInputChars, live: Boolean(c.apiKey) };
}
