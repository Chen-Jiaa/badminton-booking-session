// What admin mode says is waiting: the Today list, the count on its tab, and the cards behind it.
import { and, eq } from "drizzle-orm";
import {
  attendances,
  expenses,
  sessions,
  topUpRequests,
  users,
  withdrawalRequests,
} from "../src/db/schema";
import { withDb } from "./db";
import { expect, test, type Page } from "./fixtures";
import { SEED_SESSIONS, SEED_USERS } from "./seed";

const { admin: ADA, ben: BEN, cai: CAI, dee: DEE } = SEED_USERS;
const HOUR = 60 * 60 * 1000;

const tab = (page: Page, name: RegExp) =>
  page.getByRole("navigation", { name: "Admin" }).getByRole("link", { name });

/** Today's headline and the number on its tab have to agree. */
async function expectWaiting(page: Page, n: number) {
  const headline = n === 0 ? "All caught up" : `${n} thing${n === 1 ? " needs" : "s need"} you`;
  await expect(page.getByRole("heading", { level: 1, name: headline })).toBeVisible();
  await expect(tab(page, /Today/)).toHaveText(n === 0 ? /^\D+$/ : new RegExp(`^\\D*${n}\\D*$`));
}

/** The seed's finished game, out of the way. */
const finalizeSeeded = () =>
  withDb((db) =>
    db.update(sessions).set({ status: "LOCKED" }).where(eq(sessions.id, SEED_SESSIONS.finished)),
  );

const askToLeave = (userId: string) =>
  withDb((db) =>
    db
      .update(attendances)
      .set({ lateCancelStatus: "PENDING", lateCancelRequestedAt: new Date() })
      .where(and(eq(attendances.sessionId, SEED_SESSIONS.late), eq(attendances.userId, userId))),
  );

/** Moves the late game out of the 24h window, like a host editing the time. */
const postponeLateGame = () =>
  withDb((db) =>
    db
      .update(sessions)
      .set({
        startTime: new Date(Date.now() + 60 * HOUR),
        endTime: new Date(Date.now() + 62 * HOUR),
      })
      .where(eq(sessions.id, SEED_SESSIONS.late)),
  );

test("a finalized session leaves Today straight away", async ({ loginAs }) => {
  const admin = await loginAs("admin");
  await admin.goto("/admin/today");
  await expectWaiting(admin, 1);
  await admin.getByRole("link", { name: /Session to finalize/ }).click();
  await admin.getByRole("link", { name: "Finalize session" }).click();
  await admin.getByRole("button", { name: /Finalize/ }).first().click();
  await admin
    .getByRole("dialog")
    .getByRole("button", { name: /Finalize|Deduct|Charge/ })
    .click();
  await expect(admin.getByText("Session Locked")).toBeVisible();

  await tab(admin, /Today/).click();
  await expectWaiting(admin, 0);
});

test("a refund that lifts a member above zero takes them off Today", async ({ loginAs }) => {
  await finalizeSeeded();
  await askToLeave(BEN.id);
  await withDb((db) => db.update(users).set({ balance: "-5.00" }).where(eq(users.id, BEN.id)));
  const admin = await loginAs("admin");
  await admin.goto("/admin/today");
  await expectWaiting(admin, 2);

  await admin.getByRole("link", { name: /Late cancel to approve/ }).click();
  await admin.getByRole("button", { name: "Approve" }).click();
  await admin.getByRole("dialog").getByRole("button", { name: "Approve" }).click();
  await expect(admin.getByText(/Ben Baker refunded/)).toBeVisible();
  await tab(admin, /Today/).click();
  await expectWaiting(admin, 0);
});

test("requests that arrive while admin mode is open reach the tab count", async ({ loginAs }) => {
  const admin = await loginAs("admin");
  await admin.clock.install();
  await admin.goto("/admin/today");
  await expectWaiting(admin, 1);

  await withDb((db) =>
    db.insert(topUpRequests).values([
      { userId: BEN.id, amount: "50.00" },
      { userId: CAI.id, amount: "30.00" },
    ]),
  );
  await admin.clock.fastForward(31_000); // lists count as fresh for 30 seconds
  await tab(admin, /Members/).click();
  await expect(admin.getByRole("heading", { name: "Members" })).toBeVisible();
  await tab(admin, /Today/).click();
  await expectWaiting(admin, 3);
});

test("leaving a postponed game drops the old request to leave", async ({ loginAs }) => {
  await finalizeSeeded();
  await askToLeave(BEN.id);
  await postponeLateGame();
  const ben = await loginAs("ben");
  await ben.goto("/sessions");
  await ben.getByRole("button", { name: "Joined · cancellation pending" }).click();
  await ben
    .getByRole("dialog", { name: "Leave game?" })
    .getByRole("button", { name: "Leave", exact: true })
    .click();
  await expect(ben.getByRole("dialog")).toBeHidden();

  const [row] = await withDb((db) =>
    db
      .select({ status: attendances.status, request: attendances.lateCancelStatus })
      .from(attendances)
      .where(and(eq(attendances.sessionId, SEED_SESSIONS.late), eq(attendances.userId, BEN.id))),
  );
  expect(row).toEqual({ status: "NO", request: null });
  const admin = await loginAs("admin");
  await admin.goto("/admin/today");
  await expectWaiting(admin, 0);
});

test("the player app's Admin count skips requests from people who already left", async ({
  loginAs,
}) => {
  await askToLeave(BEN.id);
  await withDb((db) =>
    db
      .update(attendances)
      .set({ status: "NO" })
      .where(and(eq(attendances.sessionId, SEED_SESSIONS.late), eq(attendances.userId, BEN.id))),
  );
  const admin = await loginAs("admin");
  await admin.goto("/sessions");
  // Only the seed's finished game
  await expect(admin.getByRole("navigation").getByRole("link", { name: /Admin/ })).toHaveText(
    /^\D*1\D*$/,
  );
});

test("a waitlisted guest can take a freed spot when their sponsor can pay", async ({ loginAs }) => {
  await finalizeSeeded();
  await askToLeave(BEN.id);
  await withDb(async (db) => {
    await db
      .insert(users)
      .values({ id: "e2e-guest", name: "Gus Guest", isGuest: true, sponsorId: DEE.id });
    // First in line, ahead of Cai
    await db.insert(attendances).values({
      sessionId: SEED_SESSIONS.late,
      userId: "e2e-guest",
      status: "WAITLIST",
      waitlistedAt: new Date(Date.now() - 5 * HOUR),
    });
  });
  const admin = await loginAs("admin");
  await admin.goto("/admin/sessions?show=action");
  await admin.getByRole("button", { name: "Approve" }).click();
  await expect(admin.getByRole("radio", { name: /Gus Guest/ })).toBeChecked();
  await admin.getByRole("dialog").getByRole("button", { name: "Approve" }).click();
  await expect(admin.getByText("Ben Baker refunded · Gus Guest moved in")).toBeVisible();

  const [dee] = await withDb((db) => db.select().from(users).where(eq(users.id, DEE.id)));
  expect(dee.balance).toBe("30.00");
});

test("a waitlisted guest can't when their sponsor is short", async ({ loginAs }) => {
  await askToLeave(BEN.id);
  await withDb(async (db) => {
    await db
      .insert(users)
      .values({ id: "e2e-guest", name: "Gus Guest", isGuest: true, sponsorId: SEED_USERS.lou.id });
    await db.insert(attendances).values({
      sessionId: SEED_SESSIONS.late,
      userId: "e2e-guest",
      status: "WAITLIST",
      waitlistedAt: new Date(Date.now() - 5 * HOUR),
    });
  });
  const admin = await loginAs("admin");
  await admin.goto(`/admin/sessions/${SEED_SESSIONS.late}`);
  await admin.getByRole("button", { name: "Approve" }).click();
  await expect(admin.getByRole("radio", { name: /Gus Guest/ })).toBeDisabled();
  await expect(admin.getByRole("radio", { name: /Cai Chen/ })).toBeChecked();
});

test("admin cards fit a small phone with long names", async ({ loginAs }) => {
  await askToLeave(BEN.id);
  await withDb(async (db) => {
    await db
      .update(users)
      .set({ name: "Muhammad Hafizuddin bin Abdul Rahman" })
      .where(eq(users.id, BEN.id));
    await db.update(users).set({ name: "Nurul Ain binti Kamaruddin" }).where(eq(users.id, ADA.id));
    await db
      .update(sessions)
      .set({ location: "Pioneer Badminton Centre Sri Petaling Kuala Lumpur" });
    await db.insert(topUpRequests).values({ userId: BEN.id, amount: "1250.00" });
    await db.insert(withdrawalRequests).values({
      userId: BEN.id,
      amount: "30.00",
      paymentMethod: "DUITNOW",
      duitnowPhone: "0123456789",
    });
  });
  const admin = await loginAs("admin");
  for (const width of [360, 390]) {
    await admin.setViewportSize({ width, height: 800 });
    for (const path of ["/admin/today", "/admin/sessions?show=action", "/admin/money"]) {
      await admin.goto(path);
      const pageWidth = await admin.evaluate(() => document.documentElement.scrollWidth);
      expect(pageWidth, `${path} at ${width}px`).toBe(width);
    }
  }
});

test("expenses and cash flow arrive already filled in", async ({ loginAs }) => {
  await withDb((db) =>
    db.insert(expenses).values({
      category: "OTHER",
      amount: "120.00",
      note: "Shuttles in bulk",
      paidAt: new Date(),
      paidById: ADA.id,
      createdById: ADA.id,
    }),
  );
  const admin = await loginAs("admin");
  // The first page the server sends, before any script runs. A few tries: whether the
  // figures made it in used to be a race.
  for (let i = 0; i < 6; i++) {
    const money = await (await admin.request.get("/admin/money?show=expenses")).text();
    expect(money).not.toContain("No expenses recorded yet");
    const finance = await (await admin.request.get("/admin/finance")).text();
    expect(finance).not.toContain("No cash movement in this range");
  }
});

test("a player's badge on the session page doesn't break the page's HTML", async ({ loginAs }) => {
  await askToLeave(BEN.id);
  const admin = await loginAs("admin");
  const errors: string[] = [];
  admin.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await admin.goto(`/admin/sessions/${SEED_SESSIONS.late}`);
  await expect(admin.getByText("Wants out")).toBeVisible();
  expect(errors.filter((e) => /hydrat|descendant/i.test(e))).toEqual([]);
});
