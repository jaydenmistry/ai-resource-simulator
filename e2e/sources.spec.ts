import { expect, test } from "@playwright/test";

test("sources: methodology and sources render, anchors resolve", async ({ page }) => {
  await page.goto("/sources#google-2025-gemini-footprint");
  const card = page.locator("#google-2025-gemini-footprint");
  await expect(card).toBeVisible();
  await expect(card.getByRole("link")).toHaveAttribute("href", /arxiv\.org\/abs\/2508\.15734/);
  await expect(page.locator("#numbers")).toContainText("0.24");
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});
