import { expect, test as setup } from "@playwright/test";

import { ADMIN_EMAIL, ADMIN_PASSWORD, login } from "./helpers";

setup("sign in as the seeded admin", async ({ page }) => {
  await login(page, ADMIN_EMAIL, ADMIN_PASSWORD);
  await expect(page).toHaveURL(/\/admin$/);
  await page.context().storageState({ path: "playwright/.auth/admin.json" });
});
