import { expect, test, type Page } from "@playwright/test";

const GROUPS = ["Hospital", "School", "Local farms", "Personal chatbots"] as const;

async function credits(page: Page) {
  const values = await Promise.all(
    GROUPS.map(async (g) => Number(await page.getByLabel(`${g} credits`, { exact: true }).textContent())),
  );
  return Object.fromEntries(GROUPS.map((g, i) => [g, values[i]])) as Record<(typeof GROUPS)[number], number>;
}
const total = (c: Record<string, number>) => Object.values(c).reduce((a, b) => a + b, 0);

test("town: move credits, see consequences for two groups, never exceed 100, reset", async ({ page }) => {
  await page.goto("/town");
  await expect(page.getByText(/fictional town/i).first()).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("100 compute credits");

  // Starts at an even split with nothing left to give.
  expect(await credits(page)).toEqual({ Hospital: 25, School: 25, "Local farms": 25, "Personal chatbots": 25 });
  for (const g of GROUPS) await expect(page.getByRole("button", { name: `Give 5 credits to ${g}` })).toBeDisabled();

  // Trade 10 from School to Hospital.
  await page.getByRole("button", { name: "Take 5 credits from School" }).click();
  await page.getByRole("button", { name: "Take 5 credits from School" }).click();
  await page.getByRole("button", { name: "Give 5 credits to Hospital" }).click();
  await page.getByRole("button", { name: "Give 5 credits to Hospital" }).click();
  const after = await credits(page);
  expect(after.Hospital).toBe(35);
  expect(after.School).toBe(15);
  expect(total(after)).toBe(100);

  // The consequence is legible for both groups.
  const panel = page.getByRole("region", { name: /what changed/i });
  await expect(panel).toContainText("Hospital");
  await expect(panel).toContainText("School");
  await expect(panel).toContainText(/ON/);
  await expect(panel).toContainText(/OFF/);

  // Budget can't exceed 100: every "give" is disabled again, and forcing clicks does nothing.
  for (const g of GROUPS) {
    const give = page.getByRole("button", { name: `Give 5 credits to ${g}` });
    if (await give.isEnabled()) throw new Error(`${g} + should be disabled at 0 remaining`);
    await give.click({ force: true }).catch(() => {});
  }
  expect(total(await credits(page))).toBe(100);

  await page.getByRole("button", { name: /reset/i }).click();
  expect(await credits(page)).toEqual({ Hospital: 25, School: 25, "Local farms": 25, "Personal chatbots": 25 });

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});
