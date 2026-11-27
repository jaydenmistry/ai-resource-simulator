import {
  GoogleGenAI,
  HarmBlockThreshold,
  HarmCategory,
  ThinkingLevel,
  type GenerateContentConfig,
  type SafetySetting,
  type ThinkingConfig,
} from "@google/genai";
import type { TokenUsage } from "@/lib/types";
import { SYSTEM_INSTRUCTION } from "./prompt";
import { toPlainText } from "./text";
import { classifyGeminiError, GeminiCallError } from "./errors";

export interface AnswerRequest {
  apiKey: string;
  model: string;
  message: string;
  maxOutputTokens: number;
  timeoutMs: number;
}

export interface AnswerResult {
  answer: string;
  usage: TokenUsage | null;
  /** Model version the API reported, if any. */
  modelVersion: string | undefined;
}

/**
 * Keep thinking as low as the model allows (cost + latency).
 * Gemini 2.x uses a token budget; Gemini 3+ uses a thinking level.
 */
export function thinkingConfigFor(model: string): ThinkingConfig {
  if (/gemini-2\./.test(model)) return { thinkingBudget: 0 };
  return { thinkingLevel: ThinkingLevel.MINIMAL };
}

export function usageFrom(meta: {
  promptTokenCount?: number;
  candidatesTokenCount?: number;
  thoughtsTokenCount?: number;
  totalTokenCount?: number;
} | undefined): TokenUsage | null {
  if (!meta) return null;
  const promptTokens = meta.promptTokenCount ?? 0;
  const outputTokens = meta.candidatesTokenCount ?? 0;
  const thoughts = meta.thoughtsTokenCount;
  const totalTokens = meta.totalTokenCount ?? promptTokens + outputTokens + (thoughts ?? 0);
  if (promptTokens === 0 && outputTokens === 0 && totalTokens === 0) return null;
  return {
    promptTokens,
    outputTokens,
    ...(thoughts ? { thoughtsTokens: thoughts } : {}),
    totalTokens,
  };
}

/**
 * Classroom-appropriate filtering: block medium-or-higher harassment, hate, sexual and
 * dangerous content. A blocked answer comes back empty and shows the DECLINED line.
 */
export const SAFETY_SETTINGS: SafetySetting[] = [
  HarmCategory.HARM_CATEGORY_HARASSMENT,
  HarmCategory.HARM_CATEGORY_HATE_SPEECH,
  HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT,
  HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT,
].map((category) => ({ category, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE }));

const DECLINED = "(The model didn't give an answer to that one. Try asking a different way.)";

let cached: { key: string; client: GoogleGenAI } | null = null;
function clientFor(apiKey: string): GoogleGenAI {
  if (!cached || cached.key !== apiKey) cached = { key: apiKey, client: new GoogleGenAI({ apiKey }) };
  return cached.client;
}

/** One single-turn call to Gemini. Throws GeminiCallError with a ChatErrorCode. */
export async function generateAnswer(req: AnswerRequest): Promise<AnswerResult> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), req.timeoutMs);
  const config: GenerateContentConfig = {
    systemInstruction: SYSTEM_INSTRUCTION,
    maxOutputTokens: req.maxOutputTokens,
    thinkingConfig: thinkingConfigFor(req.model),
    safetySettings: SAFETY_SETTINGS,
    abortSignal: controller.signal,
  };
  try {
    const res = await clientFor(req.apiKey).models.generateContent({
      model: req.model,
      contents: req.message,
      config,
    });
    let text = "";
    try {
      text = res.text ?? "";
    } catch {
      text = "";
    }
    let answer = toPlainText(text);
    const finish = res.candidates?.[0]?.finishReason;
    if (!answer) answer = DECLINED;
    else if (finish === "MAX_TOKENS") answer += " …";
    return { answer, usage: usageFrom(res.usageMetadata), modelVersion: res.modelVersion };
  } catch (err) {
    throw new GeminiCallError(controller.signal.aborted ? "timeout" : classifyGeminiError(err));
  } finally {
    clearTimeout(timer);
  }
}
