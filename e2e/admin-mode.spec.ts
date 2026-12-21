import { expect, test } from "./fixtures";

test("Today lists what's waiting, and its rows open the right place", async ({ loginAs }) => {
  const admin = await loginAs("admin");
  await admin.goto("/admin");
  await expect(admin).toHaveURL(/\/admin\/today$/);
  // Seed: one finished game nobody has finalized
  await expect(admin.getByRole("heading", { name: "1 thing needs you" })).toBeVisible();

  await admin.getByRole("link", { name: /Session to finalize/ }).click();
  await expect(admin.getByRole("heading", { name: "Sessions", exact: true })).toBeVisible();
  await expect(admin.getByRole("article")).toContainText("Ended · not finalized");
  await admin.getByRole("link", { name: "Finalize session" }).click();
  await expect(admin.getByText("Yesterday's Hall").first()).toBeVisible();
});

test("switch to playing goes back to the tab you came from", async ({ loginAs }) => {
  const admin = await loginAs("admin");
  await admin.goto("/wallet");
  await admin.getByRole("navigation").getByRole("link", { name: /Admin/ }).click();
  await expect(admin).toHaveURL(/\/admin\/today$/);
  await admin.getByRole("button", { name: "Switch to playing" }).click();
  await expect(admin).toHaveURL(/\/wallet$/);
});

test("the old top-ups link still lands on Money", async ({ loginAs }) => {
  const admin = await loginAs("admin");
  await admin.goto("/admin/topups");
  await expect(admin).toHaveURL(/\/admin\/money$/);
});

test("admin can make a member a host from the phone sheet", async ({ loginAs }) => {
  const admin = await loginAs("admin");
  await admin.goto("/admin/members");
  await admin.getByRole("button", { name: /Pat Player/ }).click();
  await admin.getByRole("button", { name: "Make host" }).click();
  await admin
    .getByRole("dialog", { name: "Make Pat Player a host?" })
    .getByRole("button", { name: "Make host" })
    .click();
  await expect(admin.getByText("Pat Player is now a host")).toBeVisible();
});

test("players can't open admin mode", async ({ loginAs }) => {
  const player = await loginAs("player");
  await player.goto("/admin/today");
  await expect(player).toHaveURL(/\/sessions$/);
});
