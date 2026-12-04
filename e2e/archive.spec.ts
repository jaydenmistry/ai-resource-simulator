import { expect, test } from "@playwright/test";

/**
 * Archived mode: the server has no API key, so the Ask page explains that live answers are
 * off and shows the labeled example receipt instead of a composer. Run with EXPECT_ARCHIVE=1
 * against a server started without GEMINI_API_KEY.
 */
test("archived: notice and example receipt instead of the composer", async ({ page }) => {
  test.skip(process.env.EXPECT_ARCHIVE !== "1", "set EXPECT_ARCHIVE=1 against a server with no key");
  const errors: string[] = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Live answers are turned off" })).toBeVisible();
  await expect(page.getByLabel("Ask the chatbot anything")).toHaveCount(0);
  const example = page.getByRole("region", { name: "Example resource receipt" });
  await expect(example).toBeVisible();
  await expect(example).toContainText(/electricity/i);
  await page.getByRole("link", { name: /town.s comput\w* budget/i }).click();
  await expect(page).toHaveURL(/\/town$/);
  expect(errors).toEqual([]);
});
