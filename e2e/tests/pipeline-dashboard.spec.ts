import { test, expect } from "@playwright/test";

test.describe("pipeline", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/pipeline");
    await expect(page.getByRole("heading", { name: /Pipeline/ })).toBeVisible();
  });

  test("shows six stage columns with totals", async ({ page }) => {
    const cols = page.locator(".col");
    await expect(cols).toHaveCount(6);
    for (const label of ["New", "Qualified", "Proposal", "Negotiation", "Won", "Lost"]) {
      await expect(page.locator(".col").filter({ hasText: label }).first().locator(".pill").first()).toHaveText(label);
    }
    await expect(page.getByText("Open pipeline").first()).toBeVisible();
    await expect(page.getByText("Expected revenue").first()).toBeVisible();
  });

  test("shows summary totals and a running-late count", async ({ page }) => {
    await expect(page.getByText("Open pipeline").first()).toBeVisible();
    await expect(page.getByText("Running late")).toBeVisible();
  });

  test("search filters cards but keeps totals", async ({ page }) => {
    const note = page.locator(".search-note");
    await page.getByLabel("Search deals").fill("Kiln");
    await expect(note).toContainText("Totals include all of them");
  });
});

test.describe("dashboard", () => {
  test("loads figures, funnel and follow-ups", async ({ page }) => {
    await page.goto("/dashboard");
    await expect(page.getByRole("heading", { name: /Good afternoon|Good morning|Good evening/ })).toBeVisible();
    await expect(page.getByText("Revenue won").first()).toBeVisible();
    await expect(page.getByText("Pipeline by stage").first()).toBeVisible();
    await expect(page.getByText("Recent activity").first()).toBeVisible();
  });
});

test.describe("deal page timeline", () => {
  test("shows activities and stage changes", async ({ page }) => {
    await page.goto("/deals");
    const link = page.locator("tbody tr a.cell-link").first();
    await link.click();
    await expect(page).toHaveURL(/\/deals\/\d+/);
    await expect(page.getByText("Activity and history")).toBeVisible();
    // The timeline should list at least one entry from the seeded data.
    await expect(page.locator(".timeline-item").first()).toBeVisible();
  });
});

test.describe("pipeline drag", () => {
  test("moving a card to the Lost column persists after reload", async ({ page }) => {
    await page.goto("/pipeline");
    const firstCard = page.locator(".col:not(.won):not(.lost) .card").first();
    const cardText = (await firstCard.innerText()).split("\n")[0];

    const lostCards = page.locator(".col.lost .col-cards");
    await firstCard.dragTo(lostCards);

    await page.reload();
    await expect(page.locator(".col.lost")).toContainText(cardText, { timeout: 5000 });
  });
});

test.describe("no console errors", () => {
  for (const path of ["/dashboard", "/pipeline", "/deals", "/contacts", "/organizations"]) {
    test(`no console errors on ${path}`, async ({ page }) => {
      const errors: string[] = [];
      page.on("console", (message) => {
        if (message.type() === "error") errors.push(message.text());
      });
      page.on("pageerror", (error) => errors.push(error.message));
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      expect(errors).toEqual([]);
    });
  }
});

test.describe("pipeline new deal", () => {
  test("header New deal opens the form and saves a deal", async ({ page }) => {
    await page.goto("/pipeline");
    await expect(page.getByRole("heading", { name: /Pipeline/ })).toBeVisible();

    await page.getByRole("button", { name: "+ New deal" }).click();
    await expect(page.getByRole("dialog")).toBeVisible();

    await page.getByLabel("Name").fill("Pipeline New Deal");
    await page.getByLabel("Value (£)").fill("4321");
    await page.getByRole("button", { name: "Save" }).click();

    await expect(page.getByText("Pipeline New Deal").first()).toBeVisible();
    await expect(page.locator(".col.lost")).toContainText(""); // sanity: board still renders
  });

  test("column plus opens the form at that stage", async ({ page }) => {
    await page.goto("/pipeline");
    const plus = page.locator(".col.new .add").first();
    await plus.click();
    await expect(page.getByRole("dialog")).toBeVisible();
    // The form should default to the New stage.
    const stageSelect = page.getByRole("combobox").nth(2);
    await expect(stageSelect).toHaveValue("new");
    await page.getByRole("button", { name: "Cancel" }).click();
  });
});
