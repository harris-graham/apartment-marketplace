import { expect, test, type Dialog } from "@playwright/test";

import { RUN_ID, deleteRow, submitDialog, tableRow } from "./helpers";

test("province and office: create, edit, delete", async ({ page }) => {
  const province = `E2E Province ${RUN_ID}`;
  const renamed = `${province} bis`;
  const office = `E2E Bureau ${RUN_ID}`;

  await page.goto("/admin/provinces");
  await page.getByRole("button", { name: "Ajouter" }).click();
  await submitDialog(page, { text: { Nom: province } });
  await expect(tableRow(page, province)).toBeVisible();

  await tableRow(page, province).getByRole("button", { name: "Modifier" }).click();
  await submitDialog(page, { text: { Nom: renamed } });
  await expect(tableRow(page, renamed)).toBeVisible();

  await page.goto("/admin/offices");
  await page.getByRole("button", { name: "Ajouter" }).click();
  await submitDialog(page, {
    text: { Nom: office, Adresse: "1 rue du test" },
    select: { Province: renamed },
  });
  await expect(tableRow(page, office)).toContainText(renamed);

  // The province is referenced by the office: deleting it must be refused, not crash.
  await page.goto("/admin/provinces");
  const dialogTypes: string[] = [];
  const onDialog = (dialog: Dialog) => {
    dialogTypes.push(dialog.type());
    void dialog.accept();
  };
  page.on("dialog", onDialog);
  await tableRow(page, renamed).getByRole("button", { name: "Supprimer" }).click();
  await expect.poll(() => dialogTypes).toEqual(["confirm", "alert"]);
  page.off("dialog", onDialog);
  await expect(tableRow(page, renamed)).toBeVisible();

  await page.goto("/admin/offices");
  await deleteRow(page, tableRow(page, office));
  await page.goto("/admin/provinces");
  await deleteRow(page, tableRow(page, renamed));
});

test("customer: invalid phone is rejected, valid one is saved", async ({ page }) => {
  const name = `E2E Client ${RUN_ID}`;
  await page.goto("/admin/customers");
  await page.getByRole("button", { name: "Ajouter" }).click();
  await submitDialog(page, { text: { Nom: name, Téléphone: "12", Adresse: "x" } });
  await expect(page.getByText("10 chiffres")).toBeVisible();

  await submitDialog(page, { text: { Téléphone: "0341234567" } });
  await expect(tableRow(page, name)).toContainText("0341234567");
  await deleteRow(page, tableRow(page, name));
});
