import { Link } from "@tanstack/react-router";
import { Lock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { AdminSession } from "@/features/admin/server";
import { LateCancelRequests } from "@/features/sessions/roster-manage";
import { formatClock, formatCurrency, formatDay } from "@/lib/utils";
import { lateCancels, needsFinalizing, rosterCounts } from "./session-status";

const where = (s: AdminSession) => [s.location, s.createdBy.name].filter(Boolean).join(" · ");

/** One row per session: when, where, who hosts, and how full it is. */
export function SessionList({ sessions }: { sessions: AdminSession[] }) {
  return (
    <ul className="divide-y overflow-hidden rounded-2xl border bg-card">
      {sessions.map((s) => {
        const { going } = rosterCounts(s);
        const full = going >= s.maxPlayers;
        return (
          <li key={s.id} className="transition-colors hover:bg-muted/50">
            <Link
              to="/admin/sessions/$id"
              params={{ id: s.id }}
              className="flex min-h-15 items-center gap-3 px-4 py-2"
            >
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[15px] font-medium">
                  {formatDay(s.startTime)} · {formatClock(s.startTime)}
                </span>
                <span className="block truncate text-xs text-muted-foreground">
                  {where(s)}
                  {s.costPerPlayer && ` · ${formatCurrency(s.costPerPlayer)} each`}
                </span>
              </span>
              {needsFinalizing(s) ? (
                <Badge>Not finalized</Badge>
              ) : (
                <span className="flex shrink-0 items-center gap-1 text-[13px] text-muted-foreground tabular-nums">
                  {(full || s.status === "LOCKED") && <Lock className="h-3.5 w-3.5" aria-hidden />}
                  {s.status === "LOCKED" ? "Finalized" : full ? "Full" : "Open"} {going}
                  {s.status === "OPEN" && `/${s.maxPlayers}`}
                </span>
              )}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** A session waiting on an admin, with the thing to do on the card. */
export function SessionActionCard({ session: s }: { session: AdminSession }) {
  const { going, waiting } = rosterCounts(s);
  const leaving = lateCancels(s).length;
  const ended = needsFinalizing(s);
  return (
    <article className="space-y-2.5 rounded-2xl border bg-card p-4">
      <Link
        to="/admin/sessions/$id"
        params={{ id: s.id }}
        className="-m-1 flex items-start justify-between gap-3 rounded-lg p-1"
      >
        <span className="min-w-0">
          <span className="block font-semibold">
            {formatDay(s.startTime)} · {formatClock(s.startTime)}
          </span>
          <span className="block truncate text-[13px] text-muted-foreground">{where(s)}</span>
        </span>
        <span className="text-sm text-muted-foreground tabular-nums">
          {going}/{s.maxPlayers}
        </span>
      </Link>
      <div className="flex flex-wrap items-center gap-2.5 text-xs text-muted-foreground">
        {ended && <Badge>Ended · not finalized</Badge>}
        {leaving > 0 && (
          <Badge>
            {leaving} late cancel{leaving > 1 ? "s" : ""}
          </Badge>
        )}
        {ended && s.depositsHeld > 0 && <span>{formatCurrency(s.depositsHeld)} held</span>}
        {!ended && waiting > 0 && <span>{waiting} waitlisted</span>}
      </div>
      {/* Finalizing is refused while someone's request is open, so that comes first */}
      {leaving > 0 ? (
        <LateCancelRequests
          plain
          sessionId={s.id}
          deposit={parseFloat(s.minBalance)}
          attendances={s.attendances}
        />
      ) : (
        <Button asChild className="w-full">
          <Link to="/admin/sessions/$id" params={{ id: s.id }}>
            Finalize session
          </Link>
        </Button>
      )}
    </article>
  );
}
