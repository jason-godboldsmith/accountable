import { test, expect } from "@playwright/test";

test.describe("organizations table", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/organizations");
    await expect(page.getByRole("heading", { name: /Organizations/i })).toBeVisible();
  });

  test("lists sample organizations", async ({ page }) => {
    await expect(page.locator("tbody tr").first()).toBeVisible();
    const count = await page.locator("tbody tr").count();
    expect(count).toBeGreaterThan(0);
  });

  test("searches by name", async ({ page }) => {
    await page.getByLabel("Search Organizations").fill("Kiln");
    await expect(page.getByText("Kiln Monitoring")).toBeVisible();
  });

  test("opens an organization page", async ({ page }) => {
    await page.getByRole("link", { name: "Kiln Monitoring" }).first().click();
    await expect(page.getByRole("heading", { name: "Kiln Monitoring" })).toBeVisible();
  });
});

test.describe("deals table", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/deals");
    await expect(page.getByRole("heading", { name: /Deals/i })).toBeVisible();
  });

  test("shows a new deal button and rows", async ({ page }) => {
    await expect(page.getByRole("button", { name: /New deal/ })).toBeVisible();
    await expect(page.locator("tbody tr").first()).toBeVisible();
  });

  test("opens a deal page", async ({ page }) => {
    const firstLink = page.locator("tbody tr a.cell-link").first();
    await firstLink.click();
    await expect(page).toHaveURL(/\/deals\/\d+/);
  });
});
