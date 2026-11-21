import { expect, test } from "@playwright/test";

for (const path of ["/", "/town", "/sources"]) {
  test(`no duplicate element ids on ${path}`, async ({ page }) => {
    await page.goto(path);
    const dupes = await page.evaluate(() => {
      const seen = new Map<string, number>();
      document.querySelectorAll("[id]").forEach((el) => seen.set(el.id, (seen.get(el.id) ?? 0) + 1));
      return [...seen].filter(([, n]) => n > 1).map(([id]) => id);
    });
    expect(dupes).toEqual([]);
  });

  test(`no sideways scrolling on ${path}`, async ({ page }) => {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });
}

test("header stays visible after scrolling", async ({ page }) => {
  await page.goto("/sources");
  await page.mouse.wheel(0, 3000);
  await expect(page.getByRole("navigation", { name: "Main" })).toBeInViewport();
});
