import { createServerFn } from "@tanstack/react-start";
import { queryOptions } from "@tanstack/react-query";
import { createClient } from "@supabase/supabase-js";
import { db } from "@/db";
import { users, topUpRequests, withdrawalRequests, attendances, sessions } from "@/db/schema";
import { and, count, eq, lt } from "drizzle-orm";
import { countMatchesWaitingOn } from "@/features/matches/queries";
import { sessionMiddleware, setAuthCookies } from "@/middleware/auth";
import { isCustomAvatar } from "@/features/profile/avatar";

export const createSessionFn = createServerFn({ method: "POST" })
  .validator((data: { access_token: string; refresh_token?: string }) => data)
  .handler(async ({ data }) => {
    const { access_token, refresh_token } = data;

    const supabase = createClient(
      process.env.VITE_SUPABASE_URL!,
      process.env.VITE_SUPABASE_ANON_KEY!,
    );
    const { data: authData, error } = await supabase.auth.setSession({
      access_token,
      refresh_token: refresh_token ?? "",
    });

    if (error || !authData.session) {
      throw new Error("Auth failed");
    }

    const { session } = authData;
    const supabaseUser = session.user;
    const googleImage =
      supabaseUser.user_metadata?.avatar_url || supabaseUser.user_metadata?.picture || null;

    let dbUser = await db.query.users.findFirst({
      where: eq(users.id, supabaseUser.id),
    });

    const isNewUser = !dbUser;
    if (!dbUser) {
      const [newUser] = await db
        .insert(users)
        .values({
          id: supabaseUser.id,
          name:
            supabaseUser.user_metadata?.full_name ||
            supabaseUser.user_metadata?.name ||
            supabaseUser.email?.split("@")[0] ||
            "User",
          email: supabaseUser.email,
          image: googleImage,
        })
        .returning();
      dbUser = newUser;
    } else if (googleImage && dbUser.image !== googleImage && !isCustomAvatar(dbUser.image)) {
      const [updated] = await db
        .update(users)
        .set({ image: googleImage })
        .where(eq(users.id, supabaseUser.id))
        .returning();
      dbUser = updated;
    }

    await setAuthCookies(session.access_token, session.refresh_token);

    // New members get the first-sign-in screens
    return { success: true, isNewUser };
  });

export const signOutFn = createServerFn({ method: "POST" }).handler(async () => {
  const { deleteCookie } = await import("@tanstack/react-start/server");
  deleteCookie("sb-access-token");
  deleteCookie("sb-refresh-token");
});

export const fetchCurrentUserFn = createServerFn({ method: "GET" })
  .middleware([sessionMiddleware])
  .handler(async ({ context: { session } }) => {
    if (!session?.user.id) return null;

    // Runs on every page load, so don't make the match count wait on the user row
    const [dbUser, pendingMatches] = await Promise.all([
      db.query.users.findFirst({
        where: eq(users.id, session.user.id),
        columns: { role: true, balance: true, name: true, image: true, phone: true },
      }),
      countMatchesWaitingOn(session.user.id),
    ]);

    let pendingTopupsCount = 0;
    let pendingWithdrawalsCount = 0;
    let pendingLateCancelsCount = 0;
    let unfinalizedCount = 0;
    let belowZeroCount = 0;
    if (dbUser?.role === "ADMIN") {
      const [topupResult, withdrawalResult, lateCancelResult, unfinalizedResult, belowZeroResult] =
        await Promise.all([
          db
            .select({ count: count() })
            .from(topUpRequests)
            .where(and(eq(topUpRequests.status, "PENDING"), eq(topUpRequests.isDeleted, false))),
          db
            .select({ count: count() })
            .from(withdrawalRequests)
            .where(eq(withdrawalRequests.status, "PENDING")),
          db
            .select({ count: count() })
            .from(attendances)
            // A request from someone who has since left isn't waiting on anyone
            .where(and(eq(attendances.status, "YES"), eq(attendances.lateCancelStatus, "PENDING"))),
          db
            .select({ count: count() })
            .from(sessions)
            .where(and(eq(sessions.status, "OPEN"), lt(sessions.endTime, new Date()))),
          db
            .select({ count: count() })
            .from(users)
            .where(and(eq(users.isGuest, false), lt(users.balance, "0"))),
        ]);
      pendingTopupsCount = topupResult[0]?.count ?? 0;
      pendingWithdrawalsCount = withdrawalResult[0]?.count ?? 0;
      pendingLateCancelsCount = lateCancelResult[0]?.count ?? 0;
      unfinalizedCount = unfinalizedResult[0]?.count ?? 0;
      belowZeroCount = belowZeroResult[0]?.count ?? 0;
    }

    return {
      ...session.user,
      role: dbUser?.role ?? ("PLAYER" as const),
      balance: dbUser?.balance ?? "0",
      name: dbUser?.name ?? null,
      image: dbUser?.image ?? null,
      hasPhone: !!dbUser?.phone,
      pendingTopupsCount,
      pendingWithdrawalsCount,
      pendingLateCancelsCount,
      unfinalizedCount,
      belowZeroCount,
      // Everything admin mode wants an admin to deal with: the number on the Admin tab
      adminTodoCount:
        pendingTopupsCount +
        pendingWithdrawalsCount +
        pendingLateCancelsCount +
        unfinalizedCount +
        belowZeroCount,
      // Matches this player still has to accept or confirm, and a session to jump to
      pendingMatchesCount: pendingMatches.count,
      pendingMatchSessionId: pendingMatches.sessionId,
    };
  });

export const currentUserQueryOptions = () =>
  queryOptions({
    queryKey: ["current-user"],
    queryFn: () => fetchCurrentUserFn(),
    staleTime: 5 * 60 * 1000, // balance/role changes only after explicit actions that already invalidate this
  });
