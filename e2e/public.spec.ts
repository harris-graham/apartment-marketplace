import { expect, test } from "@playwright/test";

import { RUN_ID, deleteRow, submitDialog, tableRow } from "./helpers";

test.describe("public site", () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test("listing, filter and detail page", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveTitle(/Appartements à vendre/);
    const cards = page.locator('a[href^="/apartments/"]');
    await expect(cards.first()).toBeVisible();
    const total = await cards.count();

    await page.getByLabel("Prix max (Ar)").fill("1");
    await page.getByRole("button", { name: "Filtrer" }).click();
    await expect(page).toHaveURL(/maxPrice=1/);
    await expect(page.getByText("Aucun appartement")).toBeVisible();

    await page.getByRole("link", { name: "Réinitialiser" }).click();
    await expect(cards).toHaveCount(total);

    await cards.first().click();
    await expect(page).toHaveURL(/\/apartments\/\d+$/);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByText(/Ar$/).first()).toBeVisible();
  });

  test("unknown apartments are a 404", async ({ page }) => {
    expect((await page.goto("/apartments/999999999"))?.status()).toBe(404);
    expect((await page.goto("/apartments/abc"))?.status()).toBe(404);
  });
});

test("customer names are rendered as text, never as HTML", async ({ page }) => {
  const dialogs: string[] = [];
  page.on("dialog", (dialog) => {
    dialogs.push(dialog.message());
    void dialog.dismiss();
  });
  const payload = `<img src=x onerror=alert('xss')>${RUN_ID}`;

  await page.goto("/admin/customers");
  await page.getByRole("button", { name: "Ajouter" }).click();
  await submitDialog(page, { text: { Nom: payload, Téléphone: "0340000000", Adresse: "x" } });
  await expect(tableRow(page, RUN_ID)).toContainText("<img src=x");
  expect(await page.locator("img[src='x']").count()).toBe(0);
  expect(dialogs).toEqual([]);

  page.removeAllListeners("dialog");
  await deleteRow(page, tableRow(page, RUN_ID));
});
