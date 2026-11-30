import { expect, test } from "@playwright/test";

/** Security headers, CSP compatibility, and the API's cross-site / content-type guards. */

for (const path of ["/", "/town", "/sources"]) {
  test(`security headers and no CSP violations on ${path}`, async ({ page }) => {
    const violations: string[] = [];
    page.on("console", (m) => {
      if (/Content Security Policy|Refused to (load|execute|apply|connect|frame)/i.test(m.text())) violations.push(m.text());
    });
    const res = await page.goto(path);
    const h = res!.headers();
    expect(h["content-security-policy"]).toContain("frame-ancestors 'none'");
    expect(h["content-security-policy"]).toContain("object-src 'none'");
    const scriptSrc = h["content-security-policy"].split(";").find((d) => d.trim().startsWith("script-src"))!;
    expect(scriptSrc).not.toContain("unsafe-inline");
    expect(scriptSrc).toMatch(/'nonce-[A-Za-z0-9+/=]{16,}'/);
    expect(h["x-frame-options"]).toBe("DENY");
    expect(h["x-content-type-options"]).toBe("nosniff");
    expect(h["strict-transport-security"]).toMatch(/max-age=\d+/);
    expect(h["x-powered-by"]).toBeUndefined();
    await page.waitForLoadState("networkidle");
    // Exercise client behavior that relies on inline styles and transitions.
    if (path === "/town") await page.getByRole("button", { name: "Take 5 credits from School" }).click();
    if (path === "/") await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "The town" }).click();
    await page.waitForTimeout(500);
    expect(violations).toEqual([]);
  });
}

test("API rejects cross-site and non-JSON posts", async ({ request, baseURL }) => {
  const body = { message: "hi", requestId: `sec-e2e-${Date.now()}` };
  const cross = await request.post("/api/chat", {
    data: body,
    headers: { origin: "https://evil.example", "sec-fetch-site": "cross-site" },
  });
  expect(cross.status()).toBe(403);
  const plain = await request.post("/api/chat", {
    data: JSON.stringify(body),
    headers: { "content-type": "text/plain", origin: new URL(baseURL!).origin },
  });
  expect(plain.status()).toBe(400);
  const api = await request.get("/api/chat");
  expect(api.headers()["cache-control"]).toContain("no-store");
  expect(JSON.stringify(await api.json())).not.toMatch(/AIza|key/i);
});

test("Server Action payloads and stray POSTs never reach React", async ({ request }) => {
  const action = await request.post("/", {
    headers: { "next-action": "0".repeat(40), "content-type": "text/plain;charset=UTF-8" },
    data: '["$@1",["$K1"]]',
  });
  expect(action.status()).toBe(403);
  const actionGet = await request.get("/town", { headers: { "next-action": "x" } });
  expect(actionGet.status()).toBe(403);
  for (const path of ["/", "/town", "/sources", "/api/health"]) {
    expect((await request.post(path, { data: "x" })).status()).toBe(405);
  }
  expect((await request.put("/api/chat", { data: "{}" })).status()).toBe(405);
  expect((await request.delete("/api/chat")).status()).toBe(405);
  // Paths that only look like excluded assets must still go through the proxy.
  for (const path of ["/robots.txt", "/robots.txtx", "/favicon.icox", "/_next/staticx", "/_next/imagex"]) {
    const res = await request.post(path, {
      headers: { "next-action": "0".repeat(40), "content-type": "text/plain;charset=UTF-8" },
      data: "x",
    });
    expect(res.status(), path).toBe(403);
  }
  // Normal reads still work.
  expect((await request.get("/town")).status()).toBe(200);
  expect((await request.get("/robots.txt")).status()).toBe(200);
  expect((await request.get("/favicon.ico")).status()).toBe(200);
  // Build assets load, but refuse writes cleanly instead of erroring.
  const html = await (await request.get("/")).text();
  const asset = html.match(/\/_next\/static\/[^"]+\.js/)?.[0];
  expect(asset).toBeTruthy();
  expect((await request.get(asset!)).status()).toBe(200);
  expect((await request.post(asset!, { data: "x" })).status()).toBe(405);
  expect((await request.post(asset!, { headers: { "next-action": "0" }, data: "x" })).status()).toBe(403);
});
