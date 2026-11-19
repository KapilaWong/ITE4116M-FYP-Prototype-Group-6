import { expect, test, type Page } from "@playwright/test";

const stamp = Date.now().toString().slice(-7);

async function register(page: Page, handle: string, host: boolean) {
  await page.goto("/register");
  await page.getByLabel("Display name").fill(`Tester ${handle}`);
  await page.getByLabel("Username").fill(handle);
  await page.getByLabel("Email").fill(`${handle}@example.com`);
  await page.getByLabel("Password").fill("adventure123");
  if (host) await page.getByLabel(/host tables/i).check();
  await page.getByRole("button", { name: /forge account/i }).click();
  await page.waitForURL("**/hall");
}

test("a GM opens a table and a player joins, chats and rolls", async ({ browser }) => {
  const gmContext = await browser.newContext();
  const playerContext = await browser.newContext();
  const gm = await gmContext.newPage();
  const player = await playerContext.newPage();

  await register(gm, `gm${stamp}`, true);

  await gm.getByRole("button", { name: /new table/i }).click();
  await gm.getByLabel("Table name").fill("Smoke Test Vault");
  await gm.getByRole("button", { name: /open table/i }).click();
  await gm.waitForURL(/\/room\/[A-Z0-9]+/);

  const roomUrl = gm.url();
  const code = roomUrl.split("/room/")[1];

  await expect(gm.getByText("Smoke Test Vault").first()).toBeVisible();
  await expect(gm.locator("canvas")).toBeVisible();

  await register(player, `pl${stamp}`, false);
  await player.goto(`/room/${code}`);
  await player.waitForURL(new RegExp(`/room/${code}`));

  await expect(player.getByText("Tester", { exact: false }).first()).toBeVisible();

  await player.getByLabel("Chat message").fill("I take the lantern.");
  await player.getByRole("button", { name: "Send" }).click();

  await expect(gm.getByText("I take the lantern.")).toBeVisible({ timeout: 15_000 });
  await expect(player.getByText("I take the lantern.")).toBeVisible();

  await gm.getByRole("button", { name: "d20", exact: true }).click();
  await expect(gm.getByText(/d20 →/).last()).toBeVisible({ timeout: 15_000 });
  await expect(player.getByText(/d20 →/).last()).toBeVisible({ timeout: 15_000 });

  await gmContext.close();
  await playerContext.close();
});

test("players cannot reach the hall signed out", async ({ page }) => {
  await page.goto("/hall");
  await page.waitForURL("**/login**");
  await expect(page.getByRole("button", { name: /enter the hall/i })).toBeVisible();
});
