import { describe, expect, it } from "vitest";
import { readConfig, DEFAULT_MODEL } from "./config";
import { clientIp } from "./ip";
import { IpRateLimiter, SlidingWindowLimiter } from "./rateLimit";
import { RequestIdCache } from "./dedupe";
import { DailyUsageCap } from "./usageCap";
import { validateChatRequest } from "./validate";
import { errorResponse } from "./errors";

function clock(start = Date.UTC(2026, 10, 28, 12, 0, 0)) {
  let t = start;
  return { now: () => t, advance: (ms: number) => (t += ms) };
}

describe("readConfig", () => {
  it("uses defaults when env is empty", () => {
    const c = readConfig({} as NodeJS.ProcessEnv);
    expect(c.apiKey).toBeUndefined();
    expect(c.model).toBe(DEFAULT_MODEL);
    expect(c.maxInputChars).toBe(600);
    expect(c.maxOutputTokens).toBe(400);
    expect(c.timeoutMs).toBe(20_000);
  });

  it("reads overrides and ignores junk", () => {
    const c = readConfig({
      GEMINI_API_KEY: "  k  ",
      GEMINI_MODEL: "gemini-x",
      MAX_INPUT_CHARS: "800",
      RATE_LIMIT_PER_MINUTE: "abc",
      DAILY_TOKEN_CAP: "0",
    } as unknown as NodeJS.ProcessEnv);
    expect(c.apiKey).toBe("k");
    expect(c.model).toBe("gemini-x");
    expect(c.maxInputChars).toBe(800);
    expect(c.ratePerMinute).toBe(30);
    expect(c.dailyTokenCap).toBe(0);
  });

  it("treats a blank key as missing", () => {
    expect(readConfig({ GEMINI_API_KEY: "   " } as unknown as NodeJS.ProcessEnv).apiKey).toBeUndefined();
  });
});

describe("clientIp", () => {
  it("takes the first x-forwarded-for entry", () => {
    expect(clientIp(new Headers({ "x-forwarded-for": "1.2.3.4, 10.0.0.1" }))).toBe("1.2.3.4");
  });
  it("falls back to x-real-ip, then unknown", () => {
    expect(clientIp(new Headers({ "x-real-ip": "5.6.7.8" }))).toBe("5.6.7.8");
    expect(clientIp(new Headers())).toBe("unknown");
  });
});

describe("rate limiter", () => {
  it("allows up to the limit, then blocks with retryAfter until the window passes", () => {
    const c = clock();
    const l = new SlidingWindowLimiter(3, 60_000, c.now);
    expect(l.hit("a").ok).toBe(true);
    c.advance(10_000);
    expect(l.hit("a").ok).toBe(true);
    expect(l.hit("a").ok).toBe(true);
    const blocked = l.hit("a");
    expect(blocked.ok).toBe(false);
    expect(blocked.retryAfter).toBe(50);
    expect(l.hit("b").ok).toBe(true); // other IPs unaffected
    c.advance(50_000);
    expect(l.hit("a").ok).toBe(true);
  });

  it("enforces both minute and hour windows without double counting blocked hits", () => {
    const c = clock();
    const l = new IpRateLimiter(2, 3, c.now);
    expect(l.hit("ip").ok).toBe(true);
    expect(l.hit("ip").ok).toBe(true);
    expect(l.hit("ip").ok).toBe(false); // minute limit
    c.advance(61_000);
    expect(l.hit("ip").ok).toBe(true); // 3rd in the hour
    const r = l.hit("ip");
    expect(r.ok).toBe(false); // hour limit
    expect(r.retryAfter).toBeGreaterThan(60);
    c.advance(3_600_000);
    expect(l.hit("ip").ok).toBe(true);
  });
});

describe("duplicate detection", () => {
  it("rejects a repeated id within the TTL and forgets it after", () => {
    const c = clock();
    const d = new RequestIdCache(1000, c.now);
    expect(d.isDuplicate("abc")).toBe(false);
    expect(d.isDuplicate("abc")).toBe(true);
    expect(d.isDuplicate("def")).toBe(false);
    c.advance(1001);
    expect(d.isDuplicate("abc")).toBe(false);
  });

  it("stays bounded under a flood of ids", () => {
    const c = clock();
    const d = new RequestIdCache(60_000, c.now, 100);
    for (let i = 0; i < 500; i++) d.isDuplicate(`id-${i}`);
    // newest ids still remembered
    expect(d.isDuplicate("id-499")).toBe(true);
  });
});

describe("daily usage cap", () => {
  it("blocks after the request cap and resets at midnight Pacific (Gemini's free-tier reset)", () => {
    // 23:59 PST on Nov 28 is 07:59 UTC on Nov 29.
    const c = clock(Date.UTC(2026, 10, 29, 7, 59, 0));
    const cap = new DailyUsageCap(2, 0, c.now);
    expect(cap.reserve().ok).toBe(true);
    expect(cap.reserve().ok).toBe(true);
    const r = cap.reserve();
    expect(r.ok).toBe(false);
    expect(r.retryAfter).toBe(60);
    c.advance(60_000);
    expect(cap.reserve().ok).toBe(true);
  });

  it("does not reset at UTC midnight", () => {
    const c = clock(Date.UTC(2026, 10, 28, 23, 59, 0)); // 15:59 PST
    const cap = new DailyUsageCap(1, 0, c.now);
    expect(cap.reserve().ok).toBe(true);
    c.advance(120_000); // 00:01 UTC, still 16:01 PST
    const r = cap.reserve();
    expect(r.ok).toBe(false);
    expect(r.retryAfter).toBe(8 * 3600 - 60);
  });

  it("blocks once the token cap is reached", () => {
    const c = clock();
    const cap = new DailyUsageCap(100, 500, c.now);
    expect(cap.reserve().ok).toBe(true);
    cap.addTokens(500);
    expect(cap.reserve().ok).toBe(false);
  });
});

describe("validateChatRequest", () => {
  const id = "123e4567-e89b-12d3-a456-426614174000";
  it("accepts and trims a valid message", () => {
    const v = validateChatRequest({ message: "  hi  ", requestId: id }, 10);
    expect(v).toEqual({ ok: true, value: { message: "hi", requestId: id } });
  });
  it.each([
    [null],
    ["string"],
    [[]],
    [{ message: "hi" }],
    [{ message: "hi", requestId: "short" }],
    [{ message: "hi", requestId: "bad id with spaces!" }],
    [{ message: 42, requestId: id }],
    [{ message: "   ", requestId: id }],
    [{ message: "x".repeat(11), requestId: id }],
  ])("rejects %j", (body) => {
    expect(validateChatRequest(body, 10).ok).toBe(false);
  });
  it("names the limit when too long", () => {
    const v = validateChatRequest({ message: "x".repeat(11), requestId: id }, 10);
    expect(v.ok === false && v.message).toContain("10 characters");
  });
});

describe("errorResponse", () => {
  it("sets status, Retry-After and a safe body", async () => {
    const res = errorResponse("rate_limited", { retryAfter: 30 });
    expect(res.status).toBe(429);
    expect(res.headers.get("Retry-After")).toBe("30");
    const body = await res.json();
    expect(body).toMatchObject({ ok: false, error: "rate_limited", retryAfter: 30 });
  });
  it("omits Retry-After when unknown", () => {
    const res = errorResponse("upstream_error");
    expect(res.status).toBe(502);
    expect(res.headers.get("Retry-After")).toBeNull();
  });
});
