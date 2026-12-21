// What an admin has to do about a session. Client-safe.
import type { AdminSession } from "./server";

export const lateCancels = (s: AdminSession) =>
  s.attendances.filter((a) => a.status === "YES" && a.lateCancelStatus === "PENDING");

export const needsFinalizing = (s: AdminSession, now = new Date()) =>
  s.status === "OPEN" && s.endTime < now;

export const needsAction = (s: AdminSession, now = new Date()) =>
  needsFinalizing(s, now) || lateCancels(s).length > 0;

export function rosterCounts(s: AdminSession) {
  return {
    going: s.attendances.filter((a) => a.status === "YES").length,
    waiting: s.attendances.filter((a) => a.status === "WAITLIST").length,
  };
}
