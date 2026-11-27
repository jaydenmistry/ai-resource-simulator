/**
 * Runtime configuration for /api/chat, read from the environment at request
 * time (never at build time). Every limit has a default so the app runs with
 * only GEMINI_API_KEY set. See docs/CHAT.md for the full list.
 */

export const DEFAULT_MODEL = "gemini-3.5-flash-lite";

export interface ChatConfig {
  apiKey: string | undefined;
  model: string;
  maxInputChars: number;
  maxOutputTokens: number;
  timeoutMs: number;
  ratePerMinute: number;
  ratePerHour: number;
  /** Across all visitors: bounds spend even if per-IP limits are evaded. */
  globalRatePerMinute: number;
  /** Gemini calls allowed in flight at once. */
  maxConcurrent: number;
  dailyRequestCap: number;
  /** 0 disables the token cap. */
  dailyTokenCap: number;
  duplicateTtlMs: number;
}

/** Client-safe defaults (the textarea uses MAX_INPUT_CHARS too). */
export const DEFAULT_MAX_INPUT_CHARS = 600;

function intFromEnv(env: NodeJS.ProcessEnv, name: string, fallback: number, min = 0): number {
  const raw = env[name];
  if (raw === undefined || raw.trim() === "") return fallback;
  const n = Number(raw);
  if (!Number.isFinite(n) || n < min) return fallback;
  return Math.floor(n);
}

export function readConfig(env: NodeJS.ProcessEnv = process.env): ChatConfig {
  const apiKey = env.GEMINI_API_KEY?.trim();
  return {
    apiKey: apiKey ? apiKey : undefined,
    model: env.GEMINI_MODEL?.trim() || DEFAULT_MODEL,
    maxInputChars: intFromEnv(env, "MAX_INPUT_CHARS", DEFAULT_MAX_INPUT_CHARS, 1),
    maxOutputTokens: intFromEnv(env, "MAX_OUTPUT_TOKENS", 400, 16),
    timeoutMs: intFromEnv(env, "GEMINI_TIMEOUT_MS", 20_000, 1000),
    ratePerMinute: intFromEnv(env, "RATE_LIMIT_PER_MINUTE", 30, 1),
    ratePerHour: intFromEnv(env, "RATE_LIMIT_PER_HOUR", 300, 1),
    globalRatePerMinute: intFromEnv(env, "GLOBAL_RATE_LIMIT_PER_MINUTE", 120, 1),
    maxConcurrent: intFromEnv(env, "MAX_CONCURRENT_REQUESTS", 8, 1),
    dailyRequestCap: intFromEnv(env, "DAILY_REQUEST_CAP", 1500, 1),
    dailyTokenCap: intFromEnv(env, "DAILY_TOKEN_CAP", 1_000_000, 0),
    duplicateTtlMs: intFromEnv(env, "DUPLICATE_TTL_MS", 10 * 60_000, 1000),
  };
}
