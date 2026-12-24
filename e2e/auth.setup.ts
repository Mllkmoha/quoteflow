import { mkdir } from "node:fs/promises";
import path from "node:path";
import { expect, test as setup } from "@playwright/test";

const authFile = path.resolve("playwright/.auth/user.json");

setup("authenticate QuoteFlow test session", async ({ page }) => {
  const email = process.env.QUOTEFLOW_E2E_EMAIL;
  const password = process.env.QUOTEFLOW_E2E_PASSWORD;

  if (!email || !password) {
    throw new Error(
      "Set QUOTEFLOW_E2E_EMAIL and QUOTEFLOW_E2E_PASSWORD before running Playwright.",
    );
  }

  await page.goto("/login");

  await expect(
    page.getByRole("heading", { name: "Welcome back" }),
  ).toBeVisible();

  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password").fill(password);

  await page.getByRole("button", { name: "Sign in" }).click();

  await page.waitForURL(
    (url) => url.pathname === "/dashboard",
    { timeout: 15_000 },
  );

  await expect(
    page.getByRole("link", { name: "Automation Center" }),
  ).toBeVisible();

  await mkdir(path.dirname(authFile), { recursive: true });
  await page.context().storageState({ path: authFile });
});
