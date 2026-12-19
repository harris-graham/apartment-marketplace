import { expect, test } from "@playwright/test";

import { ADMIN_EMAIL, login } from "./helpers";

test.use({ storageState: { cookies: [], origins: [] } });

test("a wrong password shows an error and stays on the login page", async ({ page }) => {
  await login(page, ADMIN_EMAIL, "definitely-wrong");
  await expect(page.getByText("Identifiants incorrects.")).toBeVisible();
  await expect(page).toHaveURL(/\/login/);
});

test("admin pages redirect to login when signed out", async ({ page }) => {
  for (const path of ["/admin", "/admin/provinces", "/admin/sales"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/login\?next=/);
  }
});

test("the officers page itself is protected, not just hidden from the nav", async ({ request }) => {
  const response = await request.get("/admin/officers", { maxRedirects: 0 });
  expect([302, 307]).toContain(response.status());
});
