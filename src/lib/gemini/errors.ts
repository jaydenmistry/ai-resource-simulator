import { ApiError } from "@google/genai";
import type { ChatErrorCode } from "@/lib/types";

/** Error thrown by generateAnswer. Carries only a code; upstream text never leaves the server. */
export class GeminiCallError extends Error {
  constructor(readonly code: ChatErrorCode) {
    super(code);
    this.name = "GeminiCallError";
  }
}

function statusOf(err: unknown): number | undefined {
  if (err instanceof ApiError) return err.status;
  if (typeof err === "object" && err !== null && "status" in err) {
    const s = (err as { status: unknown }).status;
    if (typeof s === "number") return s;
  }
  return undefined;
}

/** Map an SDK/network error to a ChatErrorCode. */
export function classifyGeminiError(err: unknown): ChatErrorCode {
  const status = statusOf(err);
  const msg = err instanceof Error ? err.message : String(err);
  const name = err instanceof Error ? err.name : "";

  if (name === "AbortError" || name === "TimeoutError") return "timeout";
  if (status === 429 || /RESOURCE_EXHAUSTED/.test(msg)) return "quota_exhausted";
  if (status === 401 || status === 403 || /API_KEY_INVALID|API key not valid|PERMISSION_DENIED/i.test(msg)) {
    return "missing_credentials";
  }
  if (status === 504 || /DEADLINE_EXCEEDED/.test(msg)) return "timeout";
  return "upstream_error";
}
