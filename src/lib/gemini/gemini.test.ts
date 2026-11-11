import { beforeEach, describe, expect, it, vi } from "vitest";

const generateContent = vi.fn();

vi.mock("@google/genai", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@google/genai")>();
  return {
    ...actual,
    GoogleGenAI: class {
      models = { generateContent };
    },
  };
});

import { ApiError } from "@google/genai";
import { generateAnswer, thinkingConfigFor, usageFrom } from "./client";
import { classifyGeminiError, GeminiCallError } from "./errors";
import { toPlainText } from "./text";

const req = { apiKey: "test-key", model: "gemini-3.5-flash-lite", message: "hi", maxOutputTokens: 400, timeoutMs: 1000 };

async function codeOf(p: Promise<unknown>) {
  try {
    await p;
  } catch (e) {
    expect(e).toBeInstanceOf(GeminiCallError);
    return (e as GeminiCallError).code;
  }
  throw new Error("expected rejection");
}

beforeEach(() => {
  generateContent.mockReset();
});

describe("generateAnswer", () => {
  it("returns plain text, usage and model version", async () => {
    generateContent.mockResolvedValue({
      text: "**Hello** there",
      modelVersion: "gemini-3.5-flash-lite-07-2026",
      candidates: [{ finishReason: "STOP" }],
      usageMetadata: { promptTokenCount: 10, candidatesTokenCount: 20, thoughtsTokenCount: 5, totalTokenCount: 35 },
    });
    const r = await generateAnswer(req);
    expect(r).toEqual({
      answer: "Hello there",
      modelVersion: "gemini-3.5-flash-lite-07-2026",
      usage: { promptTokens: 10, outputTokens: 20, thoughtsTokens: 5, totalTokens: 35 },
    });
    const call = generateContent.mock.calls[0][0];
    expect(call.model).toBe("gemini-3.5-flash-lite");
    expect(call.contents).toBe("hi");
    expect(call.config.maxOutputTokens).toBe(400);
    expect(call.config.systemInstruction).toMatch(/plain text/);
    expect(call.config.abortSignal).toBeInstanceOf(AbortSignal);
  });

  it("substitutes a notice when the model returns no text", async () => {
    generateContent.mockResolvedValue({ text: undefined, candidates: [{ finishReason: "SAFETY" }], usageMetadata: { promptTokenCount: 3, totalTokenCount: 3 } });
    const r = await generateAnswer(req);
    expect(r.answer).toMatch(/didn't give an answer/);
    expect(r.usage?.promptTokens).toBe(3);
  });

  it("marks truncated answers", async () => {
    generateContent.mockResolvedValue({ text: "Part", candidates: [{ finishReason: "MAX_TOKENS" }] });
    expect((await generateAnswer(req)).answer).toBe("Part …");
  });

  it("maps 429 to quota_exhausted", async () => {
    generateContent.mockRejectedValue(new ApiError({ message: '{"error":{"status":"RESOURCE_EXHAUSTED"}}', status: 429 }));
    expect(await codeOf(generateAnswer(req))).toBe("quota_exhausted");
  });

  it("maps an invalid key to missing_credentials", async () => {
    generateContent.mockRejectedValue(new ApiError({ message: "API key not valid. Please pass a valid API key.", status: 400 }));
    expect(await codeOf(generateAnswer(req))).toBe("missing_credentials");
  });

  it("maps 500 to upstream_error", async () => {
    generateContent.mockRejectedValue(new ApiError({ message: "internal", status: 500 }));
    expect(await codeOf(generateAnswer(req))).toBe("upstream_error");
  });

  it("aborts and maps to timeout when the call takes too long", async () => {
    generateContent.mockImplementation(
      ({ config }: { config: { abortSignal: AbortSignal } }) =>
        new Promise((_, reject) => {
          config.abortSignal.addEventListener("abort", () => reject(new Error("request aborted")));
        }),
    );
    expect(await codeOf(generateAnswer({ ...req, timeoutMs: 20 }))).toBe("timeout");
  });

  it("never exposes upstream text in the thrown error", async () => {
    generateContent.mockRejectedValue(new ApiError({ message: "secret upstream detail test-key", status: 500 }));
    try {
      await generateAnswer(req);
    } catch (e) {
      expect(String((e as Error).message)).not.toContain("secret");
      expect(String((e as Error).message)).not.toContain("test-key");
    }
  });
});

describe("classifyGeminiError", () => {
  it.each([
    [Object.assign(new Error("x"), { name: "AbortError" }), "timeout"],
    [new Error("RESOURCE_EXHAUSTED: quota"), "quota_exhausted"],
    [{ status: 403 }, "missing_credentials"],
    [{ status: 504 }, "timeout"],
    [new TypeError("fetch failed"), "upstream_error"],
    ["weird", "upstream_error"],
  ])("%s -> %s", (err, code) => {
    expect(classifyGeminiError(err)).toBe(code);
  });
});

describe("helpers", () => {
  it("picks a thinking config per model family", () => {
    expect(thinkingConfigFor("gemini-2.5-flash-lite")).toEqual({ thinkingBudget: 0 });
    expect(thinkingConfigFor("gemini-3.5-flash-lite")).toHaveProperty("thinkingLevel");
  });
  it("computes usage, filling total when missing", () => {
    expect(usageFrom(undefined)).toBeNull();
    expect(usageFrom({ promptTokenCount: 2, candidatesTokenCount: 3 })).toEqual({ promptTokens: 2, outputTokens: 3, totalTokens: 5 });
  });
  it("strips markdown", () => {
    expect(toPlainText("# Title\n- one\n* two\nsome *emph* and `code`")).toBe("Title\n• one\n• two\nsome emph and code");
  });
});
