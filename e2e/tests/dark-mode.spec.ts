import { test, expect } from "@playwright/test";

test.describe("dark mode", () => {
  test("toggles dark mode and remembers after reload", async ({ page }) => {
    await page.goto("/dashboard");
    const html = page.locator("html");

    // Light is the default.
    await expect(html).not.toHaveAttribute("data-theme", "dark");

    // Toggle to dark.
    await page.getByRole("button", { name: /Switch to dark mode/ }).click();
    await expect(html).toHaveAttribute("data-theme", "dark");

    // Remembered after reload.
    await page.reload();
    await expect(html).toHaveAttribute("data-theme", "dark");

    // Toggle back to light.
    await page.getByRole("button", { name: /Switch to light mode/ }).click();
    await expect(html).not.toHaveAttribute("data-theme", "dark");

    // Remembered after reload.
    await page.reload();
    await expect(html).not.toHaveAttribute("data-theme", "dark");
  });
});