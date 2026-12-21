import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { CalendarPlus, History, Plus, SearchX } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { FilterChips } from "@/components/filter-chips";
import { SearchField } from "@/components/search-field";
import { Button } from "@/components/ui/button";
import { adminSessionsQueryOptions, type AdminSession } from "@/features/admin/server";
import { SessionActionCard, SessionList } from "@/features/admin/session-list";
import { needsAction } from "@/features/admin/session-status";
import { useSuspenseQueryDeferred } from "@/hooks/use-suspense-query-deferred";
import { formatClock, formatDate } from "@/lib/utils";

const VIEWS = ["action", "upcoming", "past"] as const;
type View = (typeof VIEWS)[number];

export const Route = createFileRoute("/_console/admin/sessions")({
  validateSearch: (search: Record<string, unknown>): { show?: View } => {
    const show = VIEWS.find((v) => v === search.show);
    return show ? { show } : {};
  },
  loader: ({ context: { queryClient } }) =>
    queryClient.ensureQueryData(adminSessionsQueryOptions()),
  component: AdminSessionsPage,
});

function matches(s: AdminSession, query: string) {
  const text = [formatDate(s.startTime), formatClock(s.startTime), s.location, s.createdBy.name]
    .join(" ")
    .toLowerCase();
  return query
    .toLowerCase()
    .split(/\s+/)
    .every((word) => text.includes(word));
}

function AdminSessionsPage() {
  const { data: allSessions } = useSuspenseQueryDeferred(adminSessionsQueryOptions());
  const { show } = Route.useSearch();
  const navigate = Route.useNavigate();
  const [search, setSearch] = useState("");

  // Past = finalized, or already over (even if not finalized yet)
  const now = new Date();
  const isPast = (s: AdminSession) => s.status === "LOCKED" || s.endTime < now;
  // Query returns newest first: upcoming reads soonest-first, past stays newest-first
  const action = allSessions.filter((s) => needsAction(s, now)).reverse();
  const upcoming = allSessions.filter((s) => !isPast(s)).reverse();
  const past = allSessions.filter(isPast);

  const view: View = show ?? (action.length > 0 ? "action" : "upcoming");
  const query = search.trim();
  const calm = upcoming.filter((s) => !action.includes(s));

  return (
    <div className="space-y-3.5">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-xl font-bold lg:text-[28px] lg:leading-9">Sessions</h1>
        <Button asChild size="sm">
          <Link to="/admin/sessions/new">
            <Plus className="mr-1 h-4 w-4" aria-hidden />
            New session
          </Link>
        </Button>
      </div>
      <SearchField
        value={search}
        onChange={setSearch}
        label="Search sessions"
        placeholder="Search by date, venue or host"
      />

      {query ? (
        <SearchResults sessions={allSessions.filter((s) => matches(s, query))} query={query} />
      ) : (
        <>
          <FilterChips
            label="Show"
            value={view}
            onChange={(next) => navigate({ search: { show: next }, replace: true })}
            options={[
              { value: "action", label: "Needs action", count: action.length, todo: true },
              { value: "upcoming", label: "Upcoming", count: upcoming.length },
              { value: "past", label: "Past", count: past.length },
            ]}
          />
          {view === "action" && (
            <>
              {action.length === 0 ? (
                <EmptyState icon={History} title="Nothing needs you right now">
                  Late cancels and finished games to finalize show up here.
                </EmptyState>
              ) : (
                <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-3.5 lg:grid-cols-2">
                  {action.map((s) => (
                    <SessionActionCard key={s.id} session={s} />
                  ))}
                </div>
              )}
              {calm.length > 0 && (
                <>
                  <h2 className="pt-2 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                    Upcoming
                  </h2>
                  <SessionList sessions={calm} />
                </>
              )}
            </>
          )}
          {view === "upcoming" &&
            (upcoming.length === 0 ? (
              <EmptyState icon={CalendarPlus} title="No upcoming sessions">
                Post one and everyone with notifications on hears about it.
              </EmptyState>
            ) : (
              <SessionList sessions={upcoming} />
            ))}
          {view === "past" &&
            (past.length === 0 ? (
              <EmptyState icon={History} title="No past sessions" />
            ) : (
              <SessionList sessions={past} />
            ))}
        </>
      )}
    </div>
  );
}

function SearchResults({ sessions, query }: { sessions: AdminSession[]; query: string }) {
  if (sessions.length === 0) {
    return (
      <EmptyState icon={SearchX} title={`No sessions match “${query}”`}>
        Try a day, a month, a venue or a host&rsquo;s name.
      </EmptyState>
    );
  }
  return <SessionList sessions={sessions} />;
}
