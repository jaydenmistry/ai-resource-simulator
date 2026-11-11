import type { ChatRequest } from "@/lib/types";

export type Validation =
  | { ok: true; value: ChatRequest }
  | { ok: false; message: string };

const REQUEST_ID = /^[A-Za-z0-9-]{8,64}$/;

/** Validate the POST /api/chat body. Messages are safe to show the audience. */
export function validateChatRequest(body: unknown, maxInputChars: number): Validation {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return { ok: false, message: "That request didn't look right. Please try again." };
  }
  const { message, requestId } = body as Record<string, unknown>;
  if (typeof requestId !== "string" || !REQUEST_ID.test(requestId)) {
    return { ok: false, message: "That request didn't look right. Please refresh and try again." };
  }
  if (typeof message !== "string") {
    return { ok: false, message: "Please type a question." };
  }
  const trimmed = message.trim();
  if (trimmed.length === 0) {
    return { ok: false, message: "Please type a question." };
  }
  if (trimmed.length > maxInputChars) {
    return {
      ok: false,
      message: `Please keep your question under ${maxInputChars} characters.`,
    };
  }
  return { ok: true, value: { message: trimmed, requestId } };
}
