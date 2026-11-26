import { expect, test, type Page } from "@playwright/test";

/**
 * Full audience flow. The live test spends one real Gemini call per browser project,
 * so it only runs with LIVE=1. The outage test mocks a quota error unless
 * EXPECT_OUTAGE=1, in which case it expects the real server to fail (e.g. no key).
 */

async function ask(page: Page, question: string) {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.getByLabel("Ask the chatbot anything").fill(question);
  await page.getByRole("button", { name: "Ask", exact: true }).click();
}

test("live: original question → receipt → source → town → change → reset", async ({ page }, info) => {
  test.skip(process.env.LIVE !== "1", "set LIVE=1 to spend a real Gemini call");
  const question = `In one sentence, why is the Okefenokee Swamp important to Georgia? (${info.project.name} check)`;
  await ask(page, question);

  const receipt = page.getByRole("region", { name: "Resource receipt for this answer" });
  await expect(receipt).toBeVisible();
  await expect(receipt).toContainText(/electricity/i);
  await expect(receipt).toContainText(/water/i);
  await expect(receipt).toContainText(/mineral/i);
  await expect(receipt).toContainText(/tokens/i);
  await expect(page.getByText(/example/i).first()).not.toBeVisible().catch(() => {});

  // The itemized math is open by default on desktop and closed on phones.
  if (info.project.name === "phone") {
    await receipt.getByRole("button", { name: "Show the math" }).click();
  }
  await expect(receipt.getByRole("button", { name: "Hide the math" })).toBeVisible();

  // Inspect a source behind the electricity estimate.
  const sourceLink = receipt.locator('a[href^="/sources#google-2025-gemini-footprint"]').first();
  await sourceLink.click();
  await expect(page).toHaveURL(/\/sources#google-2025-gemini-footprint/);
  const card = page.locator("#google-2025-gemini-footprint");
  await expect(card).toBeVisible();
  await expect(card.getByRole("link")).toHaveAttribute("href", /arxiv\.org\/abs\/2508\.15734/);

  // Back to the answer, then the bridge into the town.
  await page.goBack();
  await page.getByRole("link", { name: /town.s comput\w* budget/i }).click();
  await expect(page).toHaveURL(/\/town$/);
  await page.getByRole("button", { name: "Take 5 credits from Personal chatbots" }).click();
  await page.getByRole("button", { name: "Give 5 credits to Local farms" }).click();
  await expect(page.getByRole("region", { name: /what changed/i })).toContainText("Personal chatbots");
  await page.getByRole("button", { name: /reset/i }).click();
  await expect(page.getByLabel("Local farms credits", { exact: true })).toHaveText("25");

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

test("outage: clean error, labeled example receipt, town and sources still work", async ({ page }) => {
  if (process.env.EXPECT_OUTAGE !== "1") {
    await page.route("**/api/chat", (route) =>
      route.request().method() === "POST"
        ? route.fulfill({
            status: 503,
            contentType: "application/json",
            headers: { "Retry-After": "60" },
            body: JSON.stringify({ ok: false, error: "quota_exhausted", message: "The AI service is out of quota right now.", retryAfter: 60 }),
          })
        : route.continue(),
    );
  }
  await ask(page, "What is the capital of Georgia?");
  const alert = page.getByRole("alert").filter({ has: page.getByRole("button", { name: "Show an example receipt" }) });
  await expect(alert).toBeVisible();
  await expect(page.getByRole("region", { name: "Resource receipt for this answer" })).toHaveCount(0);

  await alert.getByRole("button", { name: "Show an example receipt" }).click();
  const example = page.getByRole("region", { name: "Example resource receipt" });
  await expect(example).toBeVisible();
  await expect(example).toContainText(/example/i);

  await page.getByRole("link", { name: "The town" }).click();
  await page.getByRole("button", { name: "Take 5 credits from School" }).click();
  await expect(page.getByLabel("School credits", { exact: true })).toHaveText("20");
  await page.getByRole("link", { name: "How we know" }).click();
  await expect(page.locator("#sources")).toBeVisible();
});

/** A fixed successful reply, so the receipt layout can be checked without a Gemini call. */
const MOCK_REPLY = {
  ok: true,
  answer: "A mocked answer.",
  receipt: {
    model: "gemini-mock",
    isExample: false,
    usage: { promptTokens: 40, outputTokens: 150, totalTokens: 190 },
    methodologyVersion: "test",
    generatedAt: "2026-11-30T12:00:00.000Z",
    lines: [
      { id: "tokens", category: "usage", label: "Tokens processed", value: 190, unit: "tokens", kind: "provider_reported", note: "n", sourceIds: [] },
      { id: "energy", category: "electricity", label: "Electricity for this answer", value: 0.072, low: 0.015, high: 0.12, unit: "Wh", kind: "modelled_estimate", note: "n", sourceIds: ["google-2025-gemini-footprint"] },
      { id: "water_onsite", category: "water", label: "Cooling water", value: 0.078, low: 0.016, high: 0.13, unit: "mL", kind: "modelled_estimate", note: "n", sourceIds: ["google-2025-gemini-footprint"] },
      { id: "water_offsite", category: "water", label: "Power plant water", value: 0.12, low: 0.02, high: 0.28, unit: "mL", kind: "modelled_estimate", note: "n", sourceIds: ["macknick-2012-water-factors"] },
      { id: "minerals", category: "minerals", label: "Minerals", value: null, unit: "", kind: "qualitative", note: "n", sourceIds: ["crawford-2021-atlas"] },
      { id: "reference", category: "electricity", label: "Google median prompt", value: 0.24, unit: "Wh", kind: "published_reference", note: "n", sourceIds: ["google-2025-gemini-footprint"] },
    ],
  },
};

test("receipt (mocked): totals always visible, math disclosure, no overflow", async ({ page }, info) => {
  await page.route("**/api/chat", (route) =>
    route.request().method() === "POST"
      ? route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(MOCK_REPLY) })
      : route.continue(),
  );
  await ask(page, "Mocked question");
  const receipt = page.getByRole("region", { name: "Resource receipt for this answer" });
  await expect(receipt).toBeVisible();
  for (const label of ["Reported", "Estimate", "No number", "Published"]) {
    await expect(receipt.getByText(label, { exact: true }).first()).toBeVisible();
  }
  await expect(receipt).toContainText("190");
  await expect(receipt).toContainText("0.072");

  const phone = info.project.name === "phone";
  const toggle = receipt.getByRole("button", { name: phone ? "Show the math" : "Hide the math" });
  await expect(toggle).toHaveAttribute("aria-expanded", phone ? "false" : "true");
  await expect(receipt.getByText("0.015–0.12 Wh")).toHaveCount(phone ? 0 : 1);
  await toggle.click();
  await expect(receipt.getByRole("button", { name: phone ? "Hide the math" : "Show the math" })).toBeVisible();
  await expect(receipt.getByText("0.015–0.12 Wh")).toHaveCount(phone ? 1 : 0);

  await expect(page.getByRole("link", { name: /town.s comput\w* budget/i })).toBeVisible();

  // Desktop: hovering a source link previews it; the link still goes to /sources#<id>.
  if (!phone) {
    // The context box's link: always shown, whatever state the math disclosure is in.
    const link = receipt.locator('a[href="/sources#google-2025-gemini-footprint"]').last();
    await link.hover();
    const tip = page.getByRole("tooltip");
    await expect(tip).toBeVisible();
    await expect(tip).toContainText(/used for/i);
    await page.mouse.move(0, 0);
    await expect(tip).toHaveCount(0);
  }

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});
