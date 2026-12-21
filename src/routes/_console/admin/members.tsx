import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowDown, ArrowUp, SearchX, Users } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { FilterChips } from "@/components/filter-chips";
import { SearchField } from "@/components/search-field";
import { balanceText, MemberSheet } from "@/features/members/member-sheet";
import { useSuspenseQueryDeferred } from "@/hooks/use-suspense-query-deferred";
import { memberDirectoryQueryOptions, type MemberRow } from "@/features/members/server";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn, formatCurrency, formatDate, formatDay } from "@/lib/utils";

const VIEWS = ["all", "owing", "hosts", "new"] as const;
type View = (typeof VIEWS)[number];

const NEW_FOR_MS = 30 * 24 * 60 * 60 * 1000;
const IN_VIEW: Record<View, (m: MemberRow) => boolean> = {
  all: () => true,
  owing: (m) => m.balance < 0,
  hosts: (m) => m.role !== "PLAYER",
  new: (m) => Date.now() - new Date(m.joinedAt).getTime() < NEW_FOR_MS,
};

export const Route = createFileRoute("/_console/admin/members")({
  validateSearch: (search: Record<string, unknown>): { show?: View } => {
    const show = VIEWS.find((v) => v === search.show);
    return show ? { show } : {};
  },
  loader: ({ context: { queryClient } }) =>
    queryClient.ensureQueryData(memberDirectoryQueryOptions()),
  component: MembersPage,
});

type SortKey = "name" | "balance" | "spent" | "toppedUp" | "sessionsAttended" | "lastPlayedAt";

const columns: { key: SortKey; label: string; numeric?: boolean }[] = [
  { key: "name", label: "Member" },
  { key: "sessionsAttended", label: "Sessions", numeric: true },
  { key: "toppedUp", label: "Topped up", numeric: true },
  { key: "spent", label: "Spent", numeric: true },
  { key: "lastPlayedAt", label: "Last played" },
  { key: "balance", label: "Balance", numeric: true },
];

function MembersPage() {
  const { data: members } = useSuspenseQueryDeferred(memberDirectoryQueryOptions());
  const { show: view = "all" } = Route.useSearch();
  const navigate = Route.useNavigate();
  const [search, setSearch] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const [sort, setSort] = useState<{ key: SortKey; desc: boolean }>({
    key: "name",
    desc: false,
  });

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = q
      ? members.filter((m) => [m.name, m.email, m.phone].some((v) => v?.toLowerCase().includes(q)))
      : members.filter(IN_VIEW[view]);

    return [...filtered].sort((a, b) => {
      const cmp = compare(a, b, sort.key);
      return sort.desc ? -cmp : cmp;
    });
  }, [members, search, sort, view]);

  const countOf = (v: View) => members.filter(IN_VIEW[v]).length;

  const toggleSort = (key: SortKey) =>
    setSort((s) => (s.key === key ? { key, desc: !s.desc } : { key, desc: key !== "name" }));

  return (
    <div className="space-y-3.5">
      <h1 className="text-xl font-bold lg:text-[28px] lg:leading-9">Members</h1>
      <SearchField
        value={search}
        onChange={setSearch}
        label="Search members"
        placeholder="Search name, email, phone"
      />
      {!search.trim() && (
        <FilterChips
          label="Show"
          value={view}
          onChange={(next) => navigate({ search: { show: next }, replace: true })}
          options={[
            { value: "all", label: "All", count: countOf("all") },
            { value: "owing", label: "Owing", count: countOf("owing") },
            { value: "hosts", label: "Hosts", count: countOf("hosts") },
            { value: "new", label: "New", count: countOf("new") },
          ]}
        />
      )}

      {rows.length === 0 ? (
        search.trim() ? (
          <EmptyState icon={SearchX} title={`No members match “${search}”`} />
        ) : (
          <EmptyState
            icon={Users}
            title={view === "owing" ? "Nobody owes the club" : "Nobody here"}
          />
        )
      ) : (
        <>
          {/* Desktop: dense table. Phone: tappable cards. */}
          <Card className="hidden overflow-hidden lg:block">
            <Table>
              <TableHeader>
                <TableRow>
                  {columns.map((col) => (
                    <TableHead
                      key={col.key}
                      className={cn("cursor-pointer select-none", col.numeric && "text-right")}
                      onClick={() => toggleSort(col.key)}
                    >
                      <span
                        className={cn(
                          "inline-flex items-center gap-1",
                          sort.key === col.key && "text-foreground",
                        )}
                      >
                        {col.label}
                        {sort.key === col.key &&
                          (sort.desc ? (
                            <ArrowDown className="h-3 w-3" />
                          ) : (
                            <ArrowUp className="h-3 w-3" />
                          ))}
                      </span>
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((m) => (
                  <TableRow key={m.id} className="cursor-pointer">
                    <TableCell>
                      <Link
                        to="/admin/members/$id"
                        params={{ id: m.id }}
                        className="flex items-center gap-3"
                      >
                        <Avatar className="h-8 w-8">
                          <AvatarImage src={m.image || undefined} />
                          <AvatarFallback className="bg-brand text-xs text-brand-foreground">
                            {m.name.charAt(0)}
                          </AvatarFallback>
                        </Avatar>
                        <span className="min-w-0">
                          <span className="flex items-center gap-2">
                            <span className="font-medium">{m.name}</span>
                            {m.role !== "PLAYER" && (
                              <Badge variant="secondary" className="text-[11px]">
                                {m.role}
                              </Badge>
                            )}
                          </span>
                          <span className="block truncate text-xs text-muted-foreground">
                            {m.email ?? m.phone ?? "—"}
                          </span>
                        </span>
                      </Link>
                    </TableCell>
                    <TableCell className="text-right">{m.sessionsAttended}</TableCell>
                    <TableCell className="text-right">{formatCurrency(m.toppedUp)}</TableCell>
                    <TableCell className="text-right">{formatCurrency(m.spent)}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {m.lastPlayedAt ? formatDate(m.lastPlayedAt) : "Never"}
                    </TableCell>
                    <TableCell
                      className={cn(
                        "text-right font-semibold tabular-nums",
                        balanceClass(m.balance),
                      )}
                    >
                      {balanceText(m.balance)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>

          <ul className="divide-y overflow-hidden rounded-2xl border bg-card lg:hidden">
            {rows.map((m) => (
              <li key={m.id}>
                <button
                  type="button"
                  aria-haspopup="dialog"
                  onClick={() => setOpenId(m.id)}
                  className="flex min-h-16 w-full items-center gap-3 px-4 py-2.5 text-left active:bg-muted"
                >
                  <Avatar className="h-9 w-9">
                    <AvatarImage src={m.image || undefined} alt="" />
                    <AvatarFallback className="bg-brand text-sm text-brand-foreground">
                      {m.name.charAt(0)}
                    </AvatarFallback>
                  </Avatar>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <span className="truncate text-[15px] font-medium">{m.name}</span>
                      {m.role !== "PLAYER" && (
                        <Badge variant="secondary" className="shrink-0 text-[11px]">
                          {m.role}
                        </Badge>
                      )}
                    </span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {m.lastPlayedAt
                        ? `${m.sessionsAttended} session${m.sessionsAttended === 1 ? "" : "s"} · last played ${shortDate(m.lastPlayedAt)}`
                        : "No sessions yet"}
                    </span>
                  </span>
                  <span
                    className={cn(
                      "shrink-0 text-[15px] font-medium tabular-nums",
                      balanceClass(m.balance),
                    )}
                  >
                    {balanceText(m.balance)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
      <MemberSheet
        member={members.find((m) => m.id === openId) ?? null}
        onClose={() => setOpenId(null)}
      />
    </div>
  );
}

function balanceClass(balance: number) {
  return balance < 0 ? "text-danger" : "";
}

/** "11 Nov" */
function shortDate(iso: string) {
  return formatDay(new Date(iso)).split(" ").slice(1).join(" ");
}

function compare(a: MemberRow, b: MemberRow, key: SortKey) {
  if (key === "name") return a.name.localeCompare(b.name);
  if (key === "lastPlayedAt") {
    // never-played sorts last in both directions would be nicer, but keeping it
    // simple: empty string sorts before any ISO date.
    return (a.lastPlayedAt ?? "").localeCompare(b.lastPlayedAt ?? "");
  }
  return a[key] - b[key];
}
