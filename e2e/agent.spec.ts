import { expect, test } from "@playwright/test";

import { RUN_ID, deleteRow, login, submitDialog, tableRow } from "./helpers";

test("an agent can sign in but is kept out of admin-only pages", async ({ page, browser }) => {
  const name = `E2E Agent ${RUN_ID}`;
  const email = `agent-${RUN_ID}@example.com`;
  const password = "agent-password-1";

  await page.goto("/admin/officers");
  await page.getByRole("button", { name: "Ajouter" }).click();
  await submitDialog(page, {
    text: { Nom: name, Email: email, "Mot de passe": password },
    select: { Rôle: "Agent" },
  });
  await expect(tableRow(page, email)).toContainText("Agent");

  const agentContext = await browser.newContext({ storageState: { cookies: [], origins: [] } });
  const agentPage = await agentContext.newPage();
  await login(agentPage, email, password);
  await expect(agentPage).toHaveURL(/\/admin$/);

  await expect(agentPage.getByRole("link", { name: "Agents" })).toHaveCount(0);
  await expect(agentPage.getByRole("link", { name: "Ventes" })).toHaveCount(0);
  for (const path of ["/admin/officers", "/admin/sales"]) {
    await agentPage.goto(path);
    await expect(agentPage).not.toHaveURL(/\/admin\/(officers|sales)/);
    await expect(agentPage.getByRole("heading", { name: /Agents|Ventes/ })).toHaveCount(0);
  }

  // Agents can work on apartments but cannot delete anything.
  await agentPage.goto("/admin/provinces");
  await expect(agentPage.getByRole("button", { name: "Supprimer" })).toHaveCount(0);
  await agentContext.close();

  await page.goto("/admin/officers");
  await deleteRow(page, tableRow(page, email));
});
