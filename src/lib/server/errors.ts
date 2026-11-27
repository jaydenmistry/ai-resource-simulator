import type { ChatErrorCode, ChatResponse } from "@/lib/types";

/** Audience-friendly messages. Never include upstream error text or secrets. */
const MESSAGES: Record<ChatErrorCode, string> = {
  missing_credentials: "The live chatbot isn't connected right now (no API key is set up on the server).",
  rate_limited: "That's a lot of questions in a short time. Please wait a moment and try again.",
  usage_cap_reached: "The chatbot has used up today's question budget for this demo.",
  quota_exhausted: "Google's service is out of capacity for this app right now. Please try again shortly.",
  timeout: "The AI took too long to answer. Please try again.",
  invalid_input: "That request didn't look right. Please try again.",
  duplicate: "That question was already sent.",
  forbidden: "Questions can only be sent from this site.",
  upstream_error: "The AI service had a problem answering. Please try again.",
};

const STATUS: Record<ChatErrorCode, number> = {
  missing_credentials: 503,
  rate_limited: 429,
  usage_cap_reached: 429,
  quota_exhausted: 503,
  timeout: 504,
  invalid_input: 400,
  duplicate: 409,
  forbidden: 403,
  upstream_error: 502,
};

export function errorMessage(code: ChatErrorCode): string {
  return MESSAGES[code];
}

export function errorStatus(code: ChatErrorCode): number {
  return STATUS[code];
}

/** Build the JSON error response (with Retry-After when known). */
export function errorResponse(
  code: ChatErrorCode,
  opts: { message?: string; retryAfter?: number } = {},
): Response {
  const body: ChatResponse = {
    ok: false,
    error: code,
    message: opts.message ?? MESSAGES[code],
    ...(opts.retryAfter !== undefined ? { retryAfter: opts.retryAfter } : {}),
  };
  const headers: Record<string, string> = { "Cache-Control": "no-store" };
  if (opts.retryAfter !== undefined) headers["Retry-After"] = String(opts.retryAfter);
  return Response.json(body, { status: STATUS[code], headers });
}
