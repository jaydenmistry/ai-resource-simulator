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
}
