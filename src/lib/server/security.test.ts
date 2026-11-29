import { beforeEach, describe, expect, it, vi } from "vitest";

const generateContent = vi.fn();
vi.mock("@google/genai", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@google/genai")>();
  return { ...actual, GoogleGenAI: class { models = { generateContent }; } };
});

import { handleChat, isCrossSite, readBodyLimited } from "./handleChat";
import { clientIp, ipKey } from "./ip";
import { SlidingWindowLimiter } from "./rateLimit";
import { ConcurrencyGate, resetGuards } from "./state";
import { SAFETY_SETTINGS } from "@/lib/gemini/client";

let n = 0;
const id = () => `sec-${Date.now()}-${n++}-abcdef`;
const env = (extra: Record<string, string> = {}) =>
  ({ GEMINI_API_KEY: "test-key", ...extra }) as unknown as NodeJS.ProcessEnv;
const ok = {
  text: "An answer.",
  candidates: [{ finishReason: "STOP" }],
  usageMetadata: { promptTokenCount: 1, candidatesTokenCount: 2, totalTokenCount: 3 },
};

function req(body: BodyInit | null, headers: Record<string, string> = {}) {
  return new Request("http://ai.example.test/api/chat", {
    method: "POST",
    headers: { host: "ai.example.test", "content-type": "application/json", "cf-connecting-ip": "1.1.1.1", ...headers },
    body,
    // @ts-expect-error Node needs duplex for stream bodies
    duplex: "half",
  });
}
const json = (o: unknown) => JSON.stringify(o);

beforeEach(() => {
  resetGuards();
  generateContent.mockReset();
  generateContent.mockResolvedValue(ok);
});

describe("clientIp", () => {
  it("prefers Cloudflare's CF-Connecting-IP", () => {
    expect(clientIp(new Headers({ "cf-connecting-ip": "203.0.113.9", "x-forwarded-for": "10.0.0.1" }))).toBe("203.0.113.9");
  });
  it("ignores values that aren't IPs so junk can't become a rate-limit key", () => {
    expect(clientIp(new Headers({ "cf-connecting-ip": "x".repeat(5000), "x-forwarded-for": "<script>, 1.2.3.4" }))).toBe("unknown");
    expect(clientIp(new Headers({ "x-forwarded-for": "2001:DB8::1" }))).toBe("2001:db8:0:0::/64");
  });
});

describe("cross-site requests", () => {
  it("detects cross-site browsers by Sec-Fetch-Site or Origin", () => {
    expect(isCrossSite(new Headers({ "sec-fetch-site": "cross-site" }))).toBe(true);
    expect(isCrossSite(new Headers({ "sec-fetch-site": "same-site" }))).toBe(true);
    expect(isCrossSite(new Headers({ origin: "https://evil.example", host: "ai.example.test" }))).toBe(true);
    expect(isCrossSite(new Headers({ origin: "null", host: "ai.example.test" }))).toBe(true);
    expect(isCrossSite(new Headers({ "sec-fetch-site": "same-origin", origin: "https://ai.example.test", host: "ai.example.test" }))).toBe(false);
    expect(isCrossSite(new Headers())).toBe(false);
    // A proxy rewriting Host can't break real visitors: the browser's same-origin signal wins.
    expect(isCrossSite(new Headers({ "sec-fetch-site": "same-origin", origin: "https://ai.example.test", host: "internal:3000" }))).toBe(false);
  });
  it("doesn't false-403 old browsers (Origin only) behind Cloudflare and two Traefiks", () => {
    const o = { origin: "https://ai.example.test" };
    // Public host in Host, with or without a default port.
    expect(isCrossSite(new Headers({ ...o, host: "ai.example.test" }))).toBe(false);
    expect(isCrossSite(new Headers({ ...o, host: "ai.example.test:443" }))).toBe(false);
    // Public host only in X-Forwarded-Host, in any position; Host is the internal hop.
    expect(isCrossSite(new Headers({ ...o, "x-forwarded-host": "ai.example.test", host: "app:3000" }))).toBe(false);
    expect(isCrossSite(new Headers({ ...o, "x-forwarded-host": "edge.internal, ai.example.test", host: "app:3000" }))).toBe(false);
    // Still cross-site when nothing matches, including look-alikes.
    expect(isCrossSite(new Headers({ origin: "https://ai.example.test.evil.example", host: "ai.example.test" }))).toBe(true);
    expect(isCrossSite(new Headers({ origin: "https://evil.example", "x-forwarded-host": "", host: "" }))).toBe(true);
    expect(isCrossSite(new Headers({ origin: "https://ai.example.test:8443", host: "ai.example.test" }))).toBe(true);
  });
  it("returns 403 without spending a Gemini call", async () => {
    const res = await handleChat(req(json({ message: "hi", requestId: id() }), { "sec-fetch-site": "cross-site", origin: "https://evil.example" }), env());
    expect(res.status).toBe(403);
    expect((await res.json()).error).toBe("forbidden");
    expect(generateContent).not.toHaveBeenCalled();
  });
  it("allows the app's own page", async () => {
    const res = await handleChat(req(json({ message: "hi", requestId: id() }), { "sec-fetch-site": "same-origin", origin: "https://ai.example.test" }), env());
    expect(res.status).toBe(200);
  });
});

describe("request body", () => {
  it("requires JSON content type", async () => {
    for (const type of ["text/plain", "application/x-www-form-urlencoded", "multipart/form-data; boundary=x"]) {
      const res = await handleChat(req(json({ message: "hi", requestId: id() }), { "content-type": type }), env());
      expect(res.status).toBe(400);
    }
    expect(generateContent).not.toHaveBeenCalled();
  });
  it("stops reading a streamed body that passes the limit, without buffering it", async () => {
    let pulled = 0;
    const stream = new ReadableStream<Uint8Array>({
      pull(c) {
        pulled += 1;
        if (pulled > 10_000) return c.close();
        c.enqueue(new Uint8Array(1024).fill(65));
      },
    });
    const res = await handleChat(req(stream), env());
    expect(res.status).toBe(400);
    expect(pulled).toBeLessThan(20);
    expect(generateContent).not.toHaveBeenCalled();
  });
  it("rejects a declared oversized length before reading", async () => {
    const r = new Request("http://x/api/chat", { method: "POST", body: "{}", headers: { "content-length": "99999999" } });
    expect(await readBodyLimited(r, 1000)).toBeNull();
  });
});

describe("ipKey", () => {
  it("buckets IPv6 by /64 so rotating the low bits doesn't dodge the per-IP limit", () => {
    expect(ipKey("2001:db8:1:2:aaaa:bbbb:cccc:dddd")).toBe("2001:db8:1:2::/64");
    expect(ipKey("2001:db8:1:2::1")).toBe(ipKey("2001:db8:1:2:ffff::9"));
    expect(ipKey("2001:db8:1:3::1")).not.toBe(ipKey("2001:db8:1:2::1"));
    expect(ipKey("::1")).toBe("0:0:0:0::/64");
  });
  it("treats IPv4-mapped IPv6 as IPv4 and leaves IPv4 alone", () => {
    expect(ipKey("::ffff:203.0.113.7")).toBe("203.0.113.7");
    expect(ipKey("::ffff:cb00:7107")).toBe("203.0.113.7");
    expect(ipKey("203.0.113.7")).toBe("203.0.113.7");
  });
  it("shares one bucket across a /64 through CF-Connecting-IP", async () => {
    const e = env({ RATE_LIMIT_PER_MINUTE: "2" });
    const from = (ip: string) => handleChat(req(json({ message: "a", requestId: id() }), { "cf-connecting-ip": ip }), e);
    expect((await from("2001:db8:5:5::1")).status).toBe(200);
    expect((await from("2001:db8:5:5::2")).status).toBe(200);
    expect((await from("2001:db8:5:5:dead:beef::3")).status).toBe(429);
    expect((await from("2001:db8:5:6::1")).status).toBe(200);
  });
});

describe("cost bounds", () => {
  it("applies a global per-minute limit across all IPs", async () => {
    const e = env({ GLOBAL_RATE_LIMIT_PER_MINUTE: "3" });
    for (let i = 0; i < 3; i++) {
      expect((await handleChat(req(json({ message: "a", requestId: id() }), { "cf-connecting-ip": `9.0.0.${i}` }), e)).status).toBe(200);
    }
    const res = await handleChat(req(json({ message: "a", requestId: id() }), { "cf-connecting-ip": "9.0.0.99" }), e);
    expect(res.status).toBe(429);
  });
  it("doesn't let junk requests use up the global limit", async () => {
    const e = env({ GLOBAL_RATE_LIMIT_PER_MINUTE: "3" });
    // Many clients sending invalid, non-JSON or duplicate requests: none of these reach Gemini.
    const dup = id();
    await handleChat(req(json({ message: "a", requestId: dup }), { "cf-connecting-ip": "8.0.0.1" }), e);
    for (let i = 0; i < 20; i++) {
      const ip = { "cf-connecting-ip": `8.0.1.${i}` };
      expect((await handleChat(req("not json", ip), e)).status).toBe(400);
      expect((await handleChat(req(json({ message: "a", requestId: dup }), ip), e)).status).toBe(409);
      expect((await handleChat(req("{}", { ...ip, "content-type": "text/plain" }), e)).status).toBe(400);
    }
    // Real questions from the class still get through (2 of the 3 slots remain).
    expect((await handleChat(req(json({ message: "b", requestId: id() }), { "cf-connecting-ip": "8.0.2.1" }), e)).status).toBe(200);
    expect((await handleChat(req(json({ message: "c", requestId: id() }), { "cf-connecting-ip": "8.0.2.2" }), e)).status).toBe(200);
    expect(generateContent).toHaveBeenCalledTimes(3);
  });
  it("caps Gemini calls in flight", async () => {
    let release!: () => void;
    generateContent.mockImplementation(() => new Promise((r) => (release = () => r(ok))));
    const e = env({ MAX_CONCURRENT_REQUESTS: "1" });
    const first = handleChat(req(json({ message: "a", requestId: id() })), e);
    await vi.waitFor(() => expect(generateContent).toHaveBeenCalledTimes(1));
    const second = await handleChat(req(json({ message: "b", requestId: id() }), { "cf-connecting-ip": "2.2.2.2" }), e);
    expect(second.status).toBe(429);
    release();
    expect((await first).status).toBe(200);
    generateContent.mockResolvedValue(ok);
    // slot is released afterwards
    expect((await handleChat(req(json({ message: "c", requestId: id() }), { "cf-connecting-ip": "3.3.3.3" }), e)).status).toBe(200);
  });
  it("ConcurrencyGate never goes negative", () => {
    const g = new ConcurrencyGate(1);
    g.release();
    expect(g.tryAcquire()).toBe(true);
    expect(g.tryAcquire()).toBe(false);
  });
  it("keeps rate-limiter memory bounded under a flood of forged IPs", () => {
    const l = new SlidingWindowLimiter(5, 60_000, Date.now, 1000);
    for (let i = 0; i < 5000; i++) l.hit(`ip-${i}`);
    expect(l.size).toBeLessThanOrEqual(1000);
  });
});

describe("Gemini call", () => {
  it("sends classroom safety settings", async () => {
    await handleChat(req(json({ message: "hi", requestId: id() })), env());
    const config = generateContent.mock.calls[0][0].config;
    expect(config.safetySettings).toEqual(SAFETY_SETTINGS);
    expect(SAFETY_SETTINGS.every((s) => s.threshold === "BLOCK_MEDIUM_AND_ABOVE")).toBe(true);
    expect(SAFETY_SETTINGS).toHaveLength(4);
  });
});
