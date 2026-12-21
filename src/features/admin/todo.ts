// What's waiting on an admin. Today lists it and the nav counts it, and both read it from
// here, so the two can't disagree. Client-safe.
import type { fetchAdminTopUpsFn } from "./server";
import type { AdminSession } from "./server";
import type { fetchMemberDirectoryFn } from "@/features/members/server";
import type { fetchAdminWithdrawalsFn } from "@/features/withdrawal/server";
import { lateCancels, needsFinalizing } from "./session-status";

type Lists = {
  sessions: AdminSession[];
  topups: Awaited<ReturnType<typeof fetchAdminTopUpsFn>>;
  withdrawals: Awaited<ReturnType<typeof fetchAdminWithdrawalsFn>>;
  members: Awaited<ReturnType<typeof fetchMemberDirectoryFn>>;
};

export function adminTodo({ sessions, topups, withdrawals, members }: Lists, now = new Date()) {
  const leaving = sessions.flatMap((s) => lateCancels(s).map((a) => ({ session: s, who: a.user })));
  const unfinalized = sessions.filter((s) => needsFinalizing(s, now));
  const owing = members.filter((m) => m.balance < 0);
  const counts = {
    sessions: leaving.length + unfinalized.length,
    money: topups.pending.length + withdrawals.pending.length,
    members: owing.length,
  };
  return {
    leaving,
    unfinalized,
    owing,
    counts: { ...counts, total: counts.sessions + counts.money + counts.members },
  };
}
