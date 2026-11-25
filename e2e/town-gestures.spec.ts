import { expect, test, type Page } from "@playwright/test";

/** Owner: agent 3. Direct manipulation on the town's credit sliders. */

const credits = async (page: Page, group: string) =>
  Number(await page.getByLabel(`${group} credits`, { exact: true }).textContent());

/** Drag a slider's thumb by `delta` credits with the mouse, pausing before release so it isn't thrown. */
async function dragBy(page: Page, group: string, delta: number, demand: number) {
  const thumb = page.getByRole("slider", { name: group });
  await thumb.scrollIntoViewIfNeeded();
  // Keep the thumb clear of the sticky budget bar and the phone sheet.
  await page.evaluate(() => window.scrollBy(0, -window.innerHeight / 4));
  const box = (await thumb.boundingBox())!;
  const track = (await thumb.locator("..").boundingBox())!;
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  const dx = (delta / demand) * track.width;
  await page.mouse.move(x, y);
  await page.mouse.down();
  for (let i = 1; i <= 12; i++) await page.mouse.move(x + (dx * i) / 12, y);
  await page.waitForTimeout(200);
  await page.mouse.up();
}

test("dragging a slider by +10 updates the bar and what changed", async ({ page }) => {
  await page.goto("/town");
  const school = page.getByRole("button", { name: "Take 5 credits from School" });
  await school.click();
  await school.click();

  await dragBy(page, "Hospital", 10, 40);
  await expect.poll(() => credits(page, "Hospital")).toBe(35);
  await expect(page.getByRole("img", { name: /Hospital 35/ })).toBeAttached();

  const panel = page.getByRole("region", { name: /what changed/i });
  await expect(panel).toContainText("Hospital");
  await expect(panel).toContainText("+10");
  await expect(panel).toContainText("Sepsis early warning");
});

test("dragging past the budget wall keeps the value at the cap", async ({ page }) => {
  await page.goto("/town");
  await dragBy(page, "Hospital", 15, 40);
  await expect(page.getByText("No credits left. Take some from another group first.").first()).toBeVisible();
  await page.waitForTimeout(600);
  expect(await credits(page, "Hospital")).toBe(25);
  await expect(page.getByRole("slider", { name: "Hospital" })).toHaveAttribute("aria-valuenow", "25");
});

test("arrow keys move a slider by 5", async ({ page }) => {
  await page.goto("/town");
  await page.getByRole("button", { name: "Take 5 credits from School" }).click();
  const slider = page.getByRole("slider", { name: "Hospital" });
  await slider.focus();
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => credits(page, "Hospital")).toBe(30);
  await expect(slider).toHaveAttribute("aria-valuetext", "30 credits, Discharge papers translated off");
  await page.keyboard.press("ArrowLeft");
  await expect.poll(() => credits(page, "Hospital")).toBe(25);
  await page.keyboard.press("Home");
  await expect.poll(() => credits(page, "Hospital")).toBe(0);
});
