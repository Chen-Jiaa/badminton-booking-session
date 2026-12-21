import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Check, ChevronRight, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { currentUserQueryOptions } from "@/features/auth/server";
import { sessionsQueryOptions } from "@/features/sessions/server";
import { TopUpDialog } from "@/features/topup/topup-dialog";
import { formatClock, formatCurrency, formatDay } from "@/lib/utils";

export function DoneStep() {
  const { data: user } = useSuspenseQuery(currentUserQueryOptions());
  const { data: sessions } = useSuspenseQuery(sessionsQueryOptions());
  const [showTopUp, setShowTopUp] = useState(false);
  const next = sessions.upcoming.slice(0, 3);
  const deposit = parseFloat(next[0]?.minBalance ?? "0");

  return (
    <>
      <span className="join-pop mt-11 flex h-16 w-16 items-center justify-center rounded-full bg-brand-strong text-on-brand-strong">
        <Check className="h-8 w-8" strokeWidth={3} aria-hidden />
      </span>
      <h1 className="mt-5 text-3xl leading-9 font-bold break-words">
        You&rsquo;re in, {user?.name?.split(" ")[0]}
      </h1>
      <p className="mt-2 text-[15px] leading-[22px] text-muted-foreground">
        {next.length === 0
          ? "There are no games posted yet. They show up in Sessions as soon as a host adds one."
          : deposit > 0
            ? `Here are the next games. Joining one holds a ${formatCurrency(deposit)} deposit from your wallet.`
            : "Here are the next games."}
      </p>

      <div className="mt-6 flex items-center gap-3 rounded-2xl bg-brand-soft px-4 py-3.5">
        <div className="flex-1">
          <p className="text-[13px] text-brand-strong">Your wallet</p>
          <p className="text-xl font-bold tabular-nums">{formatCurrency(user?.balance ?? "0")}</p>
        </div>
        <Button onClick={() => setShowTopUp(true)}>
          <Plus className="mr-1 h-4 w-4" aria-hidden />
          Top up
        </Button>
      </div>

      {next.length > 0 && (
        <>
          <h2 className="mt-6 mb-2.5 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
            Next games
          </h2>
          <ul className="divide-y overflow-hidden rounded-2xl border bg-card">
            {next.map((s) => {
              const going = s.attendances.filter((a) => a.status === "YES").length;
              const waiting = s.attendances.filter((a) => a.status === "WAITLIST").length;
              return (
                <li key={s.id}>
                  <Link
                    to="/sessions/$id"
                    params={{ id: s.id }}
                    className="flex min-h-16 items-center gap-3 px-4 py-2 active:bg-muted"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block text-[15px] font-semibold">
                        {formatDay(s.startTime)} · {formatClock(s.startTime)}
                      </span>
                      <span className="block truncate text-[13px] text-muted-foreground">
                        {going >= s.maxPlayers
                          ? `Full${waiting > 0 ? ` · ${waiting} on waitlist` : ""}`
                          : [s.location, `${going}/${s.maxPlayers} players`]
                              .filter(Boolean)
                              .join(" · ")}
                      </span>
                    </span>
                    <ChevronRight className="h-4 w-4 text-muted-foreground" aria-hidden />
                  </Link>
                </li>
              );
            })}
          </ul>
        </>
      )}

      <div className="mt-auto pt-8">
        <Button asChild size="cta" variant="outline" className="h-13">
          <Link to="/sessions">Go to Sessions</Link>
        </Button>
      </div>
      <TopUpDialog open={showTopUp} onOpenChange={setShowTopUp} />
    </>
  );
}
