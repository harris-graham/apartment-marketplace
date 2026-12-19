import { expect, test } from "@playwright/test";

import { RUN_ID, createApartment, submitDialog, tableRow } from "./helpers";

async function sell(page: import("@playwright/test").Page, address: string) {
  await tableRow(page, address).getByRole("button", { name: "Vendre" }).click();
  await submitDialog(page, { select: { Client: { index: 1 }, "Type de vente": "Comptant" } });
}

test("selling an apartment: invoice, SOLD status, gone from the public site", async ({ page }) => {
  const address = await createApartment(page, "Vente");

  await page.goto("/");
  await expect(page.getByText(address)).toBeVisible();

  await page.goto("/admin/apartments");
  await sell(page, address);
  await expect(page.getByRole("heading", { name: /Facture n°/ })).toBeVisible();
  await expect(page.getByText(address)).toBeVisible();

  await page.goto("/admin/apartments");
  await expect(tableRow(page, address)).toContainText("Vendu");
  await expect(tableRow(page, address).getByRole("button", { name: "Vendre" })).toHaveCount(0);

  await page.goto("/");
  await expect(page.getByText(address)).toHaveCount(0);

  await page.goto("/admin/sales");
  await expect(tableRow(page, address)).toContainText("Comptant");
});

test("two simultaneous sales of one apartment: exactly one wins", async ({ page, context }) => {
  const address = await createApartment(page, "Double");
  const other = await context.newPage();
  await Promise.all([page.goto("/admin/apartments"), other.goto("/admin/apartments")]);

  await tableRow(page, address).getByRole("button", { name: "Vendre" }).click();
  await tableRow(other, address).getByRole("button", { name: "Vendre" }).click();
  await submitDialog(page, { select: { Client: { index: 1 }, "Type de vente": "Crédit" } });
  await expect(page.getByRole("heading", { name: /Facture n°/ })).toBeVisible();

  // The second tab still shows the apartment as available: its sale must be refused.
  await submitDialog(other, { select: { Client: { index: 1 }, "Type de vente": "Comptant" } });
  await expect(other.locator("dialog[open]").getByText(/déjà vendu/)).toBeVisible();

  await page.goto("/admin/sales");
  await expect(page.getByRole("row").filter({ hasText: address })).toHaveCount(1);
  await expect(page.getByText(RUN_ID).first()).toBeVisible();
});
