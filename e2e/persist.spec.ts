import { expect, test } from "@playwright/test";

/** Pages render per request (for the CSP nonce), so this tab's state is kept in sessionStorage. */

test("the conversation survives visiting another page and coming back", async ({ page }) => {
  await page.route("**/api/chat", (route) =>
    route.request().method() === "POST"
      ? route.fulfill({
          status: 503,
          contentType: "application/json",
          body: JSON.stringify({ ok: false, error: "quota_exhausted", message: "Out of quota." }),
        })
      : route.continue(),
  );
  await page.goto("/");
  await page.getByLabel("Ask the chatbot anything").fill("Remember me");
  await page.getByRole("button", { name: "Ask", exact: true }).click();
  await page.getByRole("button", { name: "Show an example receipt" }).click();
  await expect(page.getByRole("region", { name: "Example resource receipt" })).toBeVisible();
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "How we know" }).click();
  await expect(page).toHaveURL(/\/sources/);
  await page.goBack();
  await expect(page.getByRole("region", { name: "Example resource receipt" })).toBeVisible();
  await expect(page.getByText("Remember me")).toBeVisible();
});

test("the town split survives visiting another page and coming back", async ({ page }) => {
  await page.goto("/town");
  await page.getByRole("button", { name: "Take 5 credits from School" }).click();
  await expect(page.getByLabel("School credits", { exact: true })).toHaveText("20");
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Ask" }).click();
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "The town" }).click();
  await expect(page.getByLabel("School credits", { exact: true })).toHaveText("20");
  await page.getByRole("button", { name: /reset/i }).click();
  await expect(page.getByLabel("School credits", { exact: true })).toHaveText("25");
});
