import { beforeEach, describe, expect, it, vi } from "vitest";

const generateContent = vi.fn();
vi.mock("@google/genai", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@google/genai")>();
  return { ...actual, GoogleGenAI: class { models = { generateContent }; } };
});

import { ApiError } from "@google/genai";
import { handleChat, chatLimits } from "./handleChat";
import { resetGuards } from "./state";

let n = 0;
const id = () => `req-${Date.now()}-${n++}-abcdef`;
const env = (extra: Record<string, string> = {}) =>
  ({ GEMINI_API_KEY: "test-key", ...extra }) as unknown as NodeJS.ProcessEnv;

function post(body: unknown, ip = "9.9.9.9") {
  return new Request("http://localhost/api/chat", {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": `${ip}, 10.0.0.1` },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

const ok = {
  text: "An answer.",
  modelVersion: "gemini-3.5-flash-lite",
  candidates: [{ finishReason: "STOP" }],
  usageMetadata: { promptTokenCount: 12, candidatesTokenCount: 30, totalTokenCount: 42 },
};

beforeEach(() => {
  resetGuards();
  generateContent.mockReset();
  generateContent.mockResolvedValue(ok);
});

describe("handleChat", () => {
  it("returns an answer and a computed receipt", async () => {
    const res = await handleChat(post({ message: "hello", requestId: id() }), env());
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.ok).toBe(true);
    expect(body.answer).toBe("An answer.");
    expect(body.receipt.model).toBe("gemini-3.5-flash-lite");
    expect(body.receipt.isExample).toBe(false);
    expect(body.receipt.usage.totalTokens).toBe(42);
    expect(generateContent.mock.calls[0][0].contents).toBe("hello");
  });

  it("returns missing_credentials without calling the API when no key is set", async () => {
    const res = await handleChat(post({ message: "hello", requestId: id() }), {} as NodeJS.ProcessEnv);
    expect(res.status).toBe(503);
    expect((await res.json()).error).toBe("missing_credentials");
    expect(generateContent).not.toHaveBeenCalled();
  });

  it("rejects invalid JSON, too-long input and missing ids with 400", async () => {
    for (const body of ["not json", { message: "x".repeat(601), requestId: id() }, { message: "hi" }]) {
      const res = await handleChat(post(body), env());
      expect(res.status).toBe(400);
      expect((await res.json()).error).toBe("invalid_input");
    }
    expect(generateContent).not.toHaveBeenCalled();
  });

  it("rejects a repeated requestId with 409", async () => {
    const rid = id();
    expect((await handleChat(post({ message: "a", requestId: rid }), env())).status).toBe(200);
    const res = await handleChat(post({ message: "a", requestId: rid }), env());
    expect(res.status).toBe(409);
    expect((await res.json()).error).toBe("duplicate");
    expect(generateContent).toHaveBeenCalledTimes(1);
  });

  it("rate limits per IP with Retry-After", async () => {
    const e = env({ RATE_LIMIT_PER_MINUTE: "2" });
    await handleChat(post({ message: "a", requestId: id() }), e);
    await handleChat(post({ message: "a", requestId: id() }), e);
    const res = await handleChat(post({ message: "a", requestId: id() }), e);
    expect(res.status).toBe(429);
    expect(Number(res.headers.get("Retry-After"))).toBeGreaterThan(0);
    expect((await res.json()).error).toBe("rate_limited");
    // a different client is unaffected
    expect((await handleChat(post({ message: "a", requestId: id() }, "8.8.8.8"), e)).status).toBe(200);
  });

  it("stops at the daily request cap", async () => {
    const e = env({ DAILY_REQUEST_CAP: "1" });
    expect((await handleChat(post({ message: "a", requestId: id() }), e)).status).toBe(200);
    const res = await handleChat(post({ message: "a", requestId: id() }, "7.7.7.7"), e);
    expect(res.status).toBe(429);
    expect((await res.json()).error).toBe("usage_cap_reached");
  });

  it.each([
    [new ApiError({ message: "RESOURCE_EXHAUSTED", status: 429 }), 503, "quota_exhausted"],
    [new ApiError({ message: "boom", status: 500 }), 502, "upstream_error"],
    [new ApiError({ message: "API key not valid", status: 400 }), 503, "missing_credentials"],
  ])("maps upstream errors (%s)", async (err, status, code) => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    generateContent.mockRejectedValue(err);
    const res = await handleChat(post({ message: "a", requestId: id() }), env());
    expect(res.status).toBe(status);
    const body = await res.json();
    expect(body.error).toBe(code);
    expect(JSON.stringify(body)).not.toContain("test-key");
    expect(body.message).not.toContain((err as Error).message);
  });

  it("maps a timeout to 504", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    generateContent.mockImplementation(
      (args: { config: { abortSignal: AbortSignal } }) =>
        new Promise((_, reject) => args.config.abortSignal.addEventListener("abort", () => reject(new Error("aborted")))),
    );
    const res = await handleChat(post({ message: "a", requestId: id() }), env({ GEMINI_TIMEOUT_MS: "1000" }));
    expect(res.status).toBe(504);
    expect((await res.json()).error).toBe("timeout");
  });
});

describe("chatLimits", () => {
  it("exposes only public limits", () => {
    expect(chatLimits(env({ MAX_INPUT_CHARS: "700" }))).toEqual({ maxInputChars: 700, live: true });
    expect(chatLimits({} as NodeJS.ProcessEnv).live).toBe(false);
  });
});
