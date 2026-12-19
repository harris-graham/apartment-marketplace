import { expect, type Locator, type Page } from "@playwright/test";

export const ADMIN_EMAIL = process.env.SEED_ADMIN_EMAIL ?? "admin@example.com";
export const ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD ?? "change-me-now";

/** Unique per run, so test data never collides with the seed or with earlier runs. */
export const RUN_ID = Date.now().toString(36);

export async function login(page: Page, email: string, password: string) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Mot de passe").fill(password);
  await page.getByRole("button", { name: "Se connecter" }).click();
}

/** The currently open form dialog (every row renders its own closed dialog). */
export function openDialog(page: Page): Locator {
  return page.locator("dialog[open]");
}

/**
 * The control of a dialog field, found by its caption. `getByLabel` can't be used: a select's
 * option texts count as part of its label text, so exact matching never succeeds.
 */
export function dialogField(dialog: Locator, caption: string): Locator {
  return dialog
    .locator("label")
    .filter({ has: dialog.page().locator(`span:text-is("${caption}")`) })
    .locator("input, select");
}

export function tableRow(page: Page, text: string): Locator {
  return page.getByRole("row").filter({ hasText: text });
}

/** Opens a dialog from a button, fills text fields, selects options, and submits. */
export async function submitDialog(
  page: Page,
  fields: { text?: Record<string, string>; select?: Record<string, string | { index: number }> },
) {
  const dialog = openDialog(page);
  await expect(dialog).toBeVisible();
  for (const [label, value] of Object.entries(fields.text ?? {})) {
    await dialogField(dialog, label).fill(value);
  }
  for (const [label, value] of Object.entries(fields.select ?? {})) {
    await dialogField(dialog, label).selectOption(
      typeof value === "string" ? { label: value } : value,
    );
  }
  await dialog.getByRole("button", { name: "Enregistrer" }).click();
}

/** Clicks a row's "Supprimer" button and accepts the native confirm() dialog. */
export async function deleteRow(page: Page, row: Locator) {
  page.once("dialog", (dialog) => void dialog.accept());
  await row.getByRole("button", { name: "Supprimer" }).click();
  await expect(row).toHaveCount(0);
}

/** Creates an AVAILABLE apartment through the admin UI and returns its address. */
export async function createApartment(page: Page, label: string): Promise<string> {
  const address = `E2E ${label} ${RUN_ID}`;
  await page.goto("/admin/apartments");
  await page.getByRole("button", { name: "Ajouter" }).click();
  await submitDialog(page, {
    text: { Adresse: address, "Prix (Ar)": "50000000" },
    select: { Site: { index: 1 } },
  });
  await expect(tableRow(page, address)).toBeVisible();
  return address;
}
