import { test, expect } from "@playwright/test";

test.describe("contacts", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/contacts");
    await expect(page.getByRole("heading", { name: /Contacts/i })).toBeVisible();
  });

  test("filters by status", async ({ page }) => {
    await page.getByRole("button", { name: /Customer/ }).first().click();
    await expect(page.getByRole("button", { name: /Customer/ }).first()).toHaveAttribute("aria-pressed", "true");
  });

  test("creates a contact", async ({ page }) => {
    await page.getByRole("button", { name: /New contact/ }).click();
    await page.getByLabel("Name", { exact: false }).fill("Test Person");
    await page.getByRole("button", { name: "Save" }).click();
    await expect(page.getByText("Test Person")).toBeVisible();
  });

  test("opens a contact page with deals column", async ({ page }) => {
    const link = page.locator("tbody tr a.cell-link").first();
    await link.click();
    await expect(page).toHaveURL(/\/contacts\/\d+/);
    await expect(page.getByText("Deals you are the main contact on")).toBeVisible();
  });
});

test.describe("deals lifecycle", () => {
  test("creates and deletes a deal", async ({ page }) => {
    await page.goto("/deals");
    await expect(page.locator("tbody tr a.cell-link").first()).toBeVisible();
    const before = await page.locator("tbody tr").count();

    await page.getByRole("button", { name: /New deal/ }).click();
    await page.getByLabel("Name").fill("Temp Deal");
    await page.getByLabel("Value (£)").fill("1234");
    await page.getByRole("button", { name: "Save" }).click();

    await expect(page.getByText("Temp Deal")).toBeVisible();
    const after = await page.locator("tbody tr").count();
    expect(after).toBe(before + 1);

    await page.getByRole("button", { name: `Delete Temp Deal` }).click();
    await expect(page.getByRole("dialog")).toContainText("This can't be undone");
    await page.getByRole("button", { name: "Delete" }).last().click();
    await expect(page.getByText("Temp Deal")).not.toBeVisible();
  });
});
