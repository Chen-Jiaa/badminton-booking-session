import { expect, test } from "./fixtures";

test("first sign-in saves your details, then everything else can be skipped", async ({
  loginAs,
}) => {
  const page = await loginAs("player");
  await page.goto("/welcome");
  await expect(page.getByRole("heading", { name: "About you" })).toBeVisible();

  await page.getByLabel("Name").fill("Patricia Player");
  await page.getByLabel("WhatsApp number").fill("012-345 6789");
  await page.getByRole("button", { name: "Continue" }).click();

  await expect(page.getByRole("heading", { name: "Add it to your Home Screen" })).toBeVisible();
  await page.getByRole("button", { name: "Not now" }).click();
  await expect(page.getByRole("heading", { name: "Hear about new sessions first" })).toBeVisible();
  await page.getByRole("button", { name: "Skip" }).click();

  await expect(page.getByRole("heading", { name: "You’re in, Patricia" })).toBeVisible();
  await page.getByRole("link", { name: "Go to Sessions" }).click();
  await expect(page).toHaveURL(/\/sessions$/);

  await page.goto("/profile");
  await expect(page.getByRole("heading", { name: "Patricia Player" })).toBeVisible();
  await expect(page.getByText("+60123456789")).toBeVisible();
});

test("a returning member sent to the alerts step sees only that step", async ({ loginAs }) => {
  const page = await loginAs("player");
  await page.goto("/welcome?step=notify&only=true");
  await expect(page.getByRole("heading", { name: "Hear about new sessions first" })).toBeVisible();
  await expect(page.getByText("1 of 1")).toBeVisible();
  await page.getByRole("button", { name: "Skip" }).click();
  await expect(page).toHaveURL(/\/sessions$/);
});

test("an unknown link says so and offers a way back", async ({ loginAs }) => {
  const page = await loginAs("player");
  await page.goto("/sessions");
  // Navigated to inside the app: `vite dev` answers a direct 404 with its own page
  await page.evaluate(() => {
    history.pushState({}, "", "/sessions/doesnotexist");
    dispatchEvent(new PopStateEvent("popstate"));
  });
  await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
  await page.getByRole("link", { name: "Go to Sessions" }).click();
  await expect(page).toHaveURL(/\/sessions$/);
});
