import { afterEach, describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { proxy } from "./proxy";

const r = (path: string, init: { method?: string; headers?: Record<string, string> } = {}) =>
  new NextRequest(new URL(path, "https://ai.example.test"), init);

afterEach(() => {
  delete process.env.ORIGIN_AUTH_SECRET;
});

describe("proxy", () => {
  it("passes normal reads and the chat POST", () => {
    expect(proxy(r("/")).status).toBe(200);
    expect(proxy(r("/api/chat", { method: "POST" })).status).toBe(200);
  });
  it("refuses Server Action payloads on any route and method", () => {
    expect(proxy(r("/", { method: "POST", headers: { "next-action": "abc" } })).status).toBe(403);
    expect(proxy(r("/town", { headers: { "next-action": "abc" } })).status).toBe(403);
  });
  it("refuses writes anywhere but /api/chat", () => {
    expect(proxy(r("/", { method: "POST" })).status).toBe(405);
    expect(proxy(r("/api/chat", { method: "PUT" })).status).toBe(405);
    expect(proxy(r("/api/health", { method: "DELETE" })).status).toBe(405);
  });
  it("enforces the optional origin secret, except on the health check", () => {
    process.env.ORIGIN_AUTH_SECRET = "s3cret-value";
    expect(proxy(r("/")).status).toBe(403);
    expect(proxy(r("/", { headers: { "x-origin-auth": "wrong-value!" } })).status).toBe(403);
    expect(proxy(r("/", { headers: { "x-origin-auth": "s3cret-value" } })).status).toBe(200);
    expect(proxy(r("/api/health")).status).toBe(200);
  });
});
