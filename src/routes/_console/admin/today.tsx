import type { ReactNode } from "react";
import { createFileRoute, Link, type LinkProps } from "@tanstack/react-router";
import {
  ArrowUpRight,
  Check,
  ChevronRight,
  CircleAlert,
  Lock,
  User,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { ClubTools } from "@/components/admin-nav";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  adminSessionsQueryOptions,
  adminTopUpsQueryOptions,
  type AdminSession,
} from "@/features/admin/server";
import { lateCancels, rosterCounts } from "@/features/admin/session-status";
import { adminTodo } from "@/features/admin/todo";
import { financeSummaryQueryOptions } from "@/features/finance/server";
import { memberDirectoryQueryOptions } from "@/features/members/server";
import { adminWithdrawalsQueryOptions } from "@/features/withdrawal/server";
import { useSuspenseQueryDeferred } from "@/hooks/use-suspense-query-deferred";
import {
  CLUB_TIME_ZONE,
  cn,
  formatClock,
  formatCurrency,
  formatDay,
  formatSigned,
  isClubToday,
} from "@/lib/utils";

export const Route = createFileRoute("/_console/admin/today")({
  loader: ({ context: { queryClient } }) =>
    Promise.all([
      queryClient.ensureQueryData(adminSessionsQueryOptions()),
      queryClient.ensureQueryData(adminTopUpsQueryOptions()),
      queryClient.ensureQueryData(adminWithdrawalsQueryOptions()),
      queryClient.ensureQueryData(memberDirectoryQueryOptions()),
      queryClient.ensureQueryData(financeSummaryQueryOptions()),
    ]),
  component: TodayPage,
});

const HOUR = 60 * 60 * 1000;
const WEEK = 7 * 24 * HOUR;

function TodayPage() {
  const { data: sessions } = useSuspenseQueryDeferred(adminSessionsQueryOptions());
  const { data: topups } = useSuspenseQueryDeferred(adminTopUpsQueryOptions());
  const { data: withdrawals } = useSuspenseQueryDeferred(adminWithdrawalsQueryOptions());
  const { data: members } = useSuspenseQueryDeferred(memberDirectoryQueryOptions());

  const now = new Date();
  const { leaving, unfinalized, owing, counts } = adminTodo(
    { sessions, topups, withdrawals, members },
    now,
  );
  // Newest first from the server; games read soonest-first
  const games = sessions
    .filter((s) => s.endTime > now && s.startTime.getTime() - now.getTime() < WEEK)
    .reverse();
  const today = games.filter((s) => s.startTime <= now || isClubToday(s.startTime, now));
  const next = sessions.filter((s) => s.startTime > now).at(-1);

  const todo: TodoRow[] = [
    {
      icon: Wallet,
      one: "Top-up to review",
      many: "Top-ups to review",
      count: topups.pending.length,
      detail: names(topups.pending.map((t) => t.user.name)),
      link: { to: "/admin/money", search: { show: "review" } },
    },
    {
      icon: CircleAlert,
      one: "Late cancel to approve",
      many: "Late cancels to approve",
      count: leaving.length,
      detail:
        leaving.length === 1
          ? [
              leaving[0].who.name,
              `${formatDay(leaving[0].session.startTime)}, ${formatClock(leaving[0].session.startTime)}`,
              hoursToGo(leaving[0].session.startTime, now),
            ]
              .filter(Boolean)
              .join(" · ")
          : names(leaving.map((l) => l.who.name)),
      link: { to: "/admin/sessions", search: { show: "action" } },
    },
    {
      icon: Lock,
      one: "Session to finalize",
      many: "Sessions to finalize",
      count: unfinalized.length,
      detail: names(unfinalized.map((s) => formatDay(s.startTime))),
      link: { to: "/admin/sessions", search: { show: "action" } },
    },
    {
      icon: User,
      one: "Member below zero",
      many: "Members below zero",
      count: owing.length,
      detail:
        owing.length === 1 ? (
          <>
            {owing[0].name} ·{" "}
            <span className="font-medium text-danger">{formatSigned(owing[0].balance)}</span>
          </>
        ) : (
          names(owing.map((m) => m.name))
        ),
      link: { to: "/admin/members", search: { show: "owing" } },
    },
    {
      icon: ArrowUpRight,
      one: "Payout to send",
      many: "Payouts to send",
      count: withdrawals.pending.length,
      detail: names(withdrawals.pending.map((w) => w.user.name)),
      link: { to: "/admin/money", search: { show: "review" } },
    },
  ];
  const total = counts.total;

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[13px] text-muted-foreground">
          {now.toLocaleDateString("en-GB", {
            timeZone: CLUB_TIME_ZONE,
            weekday: "long",
            day: "numeric",
            month: "long",
          })}
        </p>
        <h1 className="text-2xl font-bold lg:text-[28px] lg:leading-9">
          {total === 0 ? "All caught up" : `${total} thing${total === 1 ? " needs" : "s need"} you`}
        </h1>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="space-y-6">
          {total === 0 ? (
            <div className="flex flex-col items-center rounded-2xl border bg-card px-6 py-9 text-center">
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-soft text-brand-strong">
                <Check className="h-6 w-6" strokeWidth={2.5} aria-hidden />
              </span>
              <p className="mt-4 font-semibold">Nothing needs you right now</p>
              <p className="mt-1 text-sm text-balance text-muted-foreground">
                No top-ups, payouts, late cancels or unfinalized games.
              </p>
            </div>
          ) : (
            <section
              aria-label="To do"
              className="divide-y overflow-hidden rounded-2xl border bg-card"
            >
              {/* What's waiting first, the rest greyed underneath */}
              {[...todo]
                .sort((a, b) => Number(b.count > 0) - Number(a.count > 0))
                .map((row) => (
                  <TodoItem key={row.many} row={row} />
                ))}
            </section>
          )}

          <section className="lg:hidden">
            <h2 className="mb-2.5 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
              Today&rsquo;s games
            </h2>
            {today.length === 0 ? (
              <p className="rounded-2xl border bg-card px-4 py-4 text-sm text-muted-foreground">
                No games today.
                {next && ` Next: ${formatDay(next.startTime)}, ${formatClock(next.startTime)}.`}
              </p>
            ) : (
              <div className="space-y-2.5">
                {today.map((s) => (
                  <GameCard key={s.id} session={s} live={s.startTime <= now} />
                ))}
              </div>
            )}
          </section>

          <WeekTable games={games} now={now} />
          <ClubTools />
        </div>

        <SurplusCard />
      </div>
    </div>
  );
}

type TodoRow = {
  icon: LucideIcon;
  one: string;
  many: string;
  count: number;
  detail: ReactNode;
  link: LinkProps;
};

/** "Siti, Farah" or "Siti, Farah +2" */
function names(list: string[]) {
  const shown = list.slice(0, 2).join(", ");
  return list.length > 2 ? `${shown} +${list.length - 2}` : shown;
}

function hoursToGo(start: Date, now: Date) {
  const hours = Math.round((start.getTime() - now.getTime()) / HOUR);
  return hours > 0 ? `${hours} h to go` : null;
}

function TodoItem({ row }: { row: TodoRow }) {
  const icon = (
    <span
      className={cn(
        "flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-muted",
        row.count === 0 && "text-muted-foreground",
      )}
    >
      <row.icon className="h-[18px] w-[18px]" aria-hidden />
    </span>
  );

  if (row.count === 0) {
    return (
      <div className="flex min-h-14 items-center gap-3 px-4 py-2 text-muted-foreground">
        {icon}
        <span className="flex-1 text-[15px]">{row.many}</span>
        <span className="flex items-center gap-1 text-[13px] font-medium">
          <Check className="h-3.5 w-3.5" aria-hidden />
          Up to date
        </span>
      </div>
    );
  }
  return (
    <Link
      {...row.link}
      className="flex min-h-15 items-center gap-3 px-4 py-2 transition-colors hover:bg-muted/50 active:bg-muted"
    >
      {icon}
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-medium">
          {row.count === 1 ? row.one : row.many}
        </span>
        <span className="block truncate text-xs text-muted-foreground">{row.detail}</span>
      </span>
      <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-brand-soft px-2 text-[13px] font-semibold text-brand-strong tabular-nums">
        {row.count}
      </span>
      <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
    </Link>
  );
}

function GameCard({ session: s, live }: { session: AdminSession; live: boolean }) {
  const { going, waiting } = rosterCounts(s);
  const wantsOut = lateCancels(s).length > 0;
  const stats = [
    [`${going}/${s.maxPlayers}`, "players"],
    [formatCurrency(s.depositsHeld), "deposits held"],
    [String(waiting), "on waitlist"],
  ];
  return (
    <Link
      to="/admin/sessions/$id"
      params={{ id: s.id }}
      className="block rounded-2xl border bg-card p-4 active:bg-muted"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-semibold">
            {formatClock(s.startTime)} – {formatClock(s.endTime)}
          </p>
          <p className="truncate text-[13px] text-muted-foreground">
            {[s.location, s.createdBy.name].filter(Boolean).join(" · ")}
          </p>
        </div>
        {wantsOut ? (
          <Badge>Wants out</Badge>
        ) : (
          live && (
            <span className="flex items-center gap-1.5 text-[13px] font-medium">
              <span className="h-2 w-2 rounded-full bg-brand-strong" aria-hidden />
              Live
            </span>
          )
        )}
      </div>
      <dl className="mt-3 grid grid-cols-3 gap-2">
        {stats.map(([value, label]) => (
          <div key={label} className="flex flex-col-reverse">
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="font-medium tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
    </Link>
  );
}

/** Desktop only. */
function WeekTable({ games, now }: { games: AdminSession[]; now: Date }) {
  return (
    <section className="hidden overflow-hidden rounded-2xl border bg-card lg:block">
      <h2 className="border-b px-4.5 py-3.5 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
        This week&rsquo;s games
      </h2>
      {games.length === 0 ? (
        <p className="px-4.5 py-5 text-sm text-muted-foreground">No games in the next 7 days.</p>
      ) : (
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-muted-foreground [&>th]:py-2.5 [&>th]:font-medium">
              <th className="pl-4.5">Session</th>
              <th className="px-2.5">Host</th>
              <th className="px-2.5 text-right">Spots</th>
              <th className="pr-4.5 text-right">Held</th>
            </tr>
          </thead>
          <tbody>
            {games.map((s) => (
              <tr key={s.id} className="border-t tabular-nums [&>td]:py-3">
                <td className="pl-4.5">
                  <Link
                    to="/admin/sessions/$id"
                    params={{ id: s.id }}
                    className="underline-offset-4 hover:underline"
                  >
                    {formatDay(s.startTime)}, {formatClock(s.startTime)}
                  </Link>
                  {s.startTime <= now && <Badge className="ml-2">Live</Badge>}
                </td>
                <td className="px-2.5">{s.createdBy.name}</td>
                <td className="px-2.5 text-right">
                  {rosterCounts(s).going}/{s.maxPlayers}
                </td>
                <td className="pr-4.5 text-right">{formatCurrency(s.depositsHeld)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

/** Desktop only; phones have it on Money. */
function SurplusCard() {
  const { data: summary } = useSuspenseQueryDeferred(financeSummaryQueryOptions());
  if (!summary) return null;
  const short = summary.trueSurplus < 0;
  const lines = [
    ["Club cash", summary.clubCash],
    ["Owed to members", summary.memberLiability],
    ["Owed to organisers", summary.owedToAccountant],
    ["Unpaid bills", summary.unpaidExpenses],
  ] as const;
  return (
    <section aria-label="Money" className="hidden rounded-2xl border bg-card p-4.5 lg:block">
      <p className="text-[13px] text-muted-foreground">{short ? "Shortfall" : "Surplus"}</p>
      <p className={cn("text-3xl font-bold tabular-nums", short && "text-danger")}>
        {formatSigned(summary.trueSurplus)}
      </p>
      <p className="mt-2 text-[13px] text-muted-foreground">
        {short
          ? "Cash on hand doesn't cover what's owed."
          : "Cash on hand covers everything owed, with this much spare."}
      </p>
      <dl className="mt-3 divide-y border-t text-sm">
        {lines.map(([label, value]) => (
          <div key={label} className="flex justify-between py-2">
            <dt>{label}</dt>
            <dd className="font-semibold tabular-nums">{formatCurrency(value)}</dd>
          </div>
        ))}
      </dl>
      <Button asChild variant="outline" className="mt-2 w-full">
        <Link to="/admin/money">Open Money</Link>
      </Button>
    </section>
  );
}
