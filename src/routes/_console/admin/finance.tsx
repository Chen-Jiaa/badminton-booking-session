import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useSuspenseQueryDeferred } from "@/hooks/use-suspense-query-deferred";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn, formatCurrency, formatDateTime, formatSigned } from "@/lib/utils";
import { ChevronLeft, Download } from "lucide-react";
import {
  cashFlowQueryOptions,
  financeSummaryQueryOptions,
  type FinanceSummary,
  type OwedToPayer,
} from "@/features/finance/server";
import { EmptyCard, Responsive } from "@/features/finance/tables";

export const Route = createFileRoute("/_console/admin/finance")({
  loader: ({ context: { queryClient } }) =>
    Promise.all([
      queryClient.ensureQueryData(cashFlowQueryOptions()),
      queryClient.ensureQueryData(financeSummaryQueryOptions()),
    ]),
  component: FinancePage,
});

type Summary = FinanceSummary & { owedBreakdown: OwedToPayer[] };

function FinancePage() {
  const { data: summary } = useSuspenseQueryDeferred(financeSummaryQueryOptions());

  return (
    <div className="space-y-5">
      <div>
        <Link
          to="/admin/money"
          className="-ml-1 inline-flex h-11 items-center gap-1 pr-2 text-sm font-medium text-brand-strong"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden />
          Money
        </Link>
        <h1 className="text-xl font-bold lg:text-[28px] lg:leading-9">Finance</h1>
      </div>

      {summary && <SummarySection summary={summary} />}

      <section className="space-y-3">
        <h2 className="font-semibold">Cash flow</h2>
        <CashFlow />
      </section>

      <ExportSection />
    </div>
  );
}

/* ── Summary ──────────────────────────────────────────────────────────────── */

function SummarySection({ summary }: { summary: Summary }) {
  // `trueSurplus` ignores money already earmarked for recovery at lock, so it
  // only goes red when the club is genuinely short.
  const short = summary.trueSurplus < 0;
  const awaiting = summary.recoverableAtLock > 0;

  return (
    <div className="space-y-3">
      <div className="grid gap-3 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">
              {short ? "Shortfall" : "Surplus"}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <p className={`text-3xl font-bold tabular-nums ${short ? "text-danger" : ""}`}>
              {formatSigned(summary.trueSurplus)}
            </p>
            {awaiting ? (
              <p className="text-xs text-muted-foreground">
                {formatCurrency(summary.surplus)} on paper, of which{" "}
                <span className="font-medium">{formatCurrency(summary.recoverableAtLock)}</span> is
                spend on open sessions that players get charged for at lock.
              </p>
            ) : (
              <p className="text-xs text-muted-foreground">
                {short
                  ? "Cash on hand doesn't cover what's owed."
                  : "Cash on hand covers everything owed, with this much spare."}
              </p>
            )}
          </CardContent>
        </Card>

        <div className="grid grid-cols-2 gap-3 lg:col-span-2 lg:grid-cols-4">
          <StatCard label="Club cash" value={summary.clubCash} />
          <StatCard label="Owed to members" value={summary.memberLiability} />
          <StatCard label="Owed to organisers" value={summary.owedToAccountant} />
          <StatCard label="Unpaid bills" value={summary.unpaidExpenses} />
        </div>
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        {summary.owedBreakdown.length > 0 && (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-muted-foreground">
                Out of pocket — needs paying back
              </CardTitle>
            </CardHeader>
            <CardContent className="text-sm space-y-1">
              {summary.owedBreakdown.map((p) => (
                <div key={p.id} className="flex justify-between">
                  <span>{p.name}</span>
                  <span className="font-semibold tabular-nums">{formatCurrency(p.amount)}</span>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        <div className="px-1 py-2 text-xs text-muted-foreground space-y-1">
          <SplitRow label="Total top-ups received" value={`+${formatCurrency(summary.cashIn)}`} />
          <SplitRow
            label="Withdrawals paid out"
            value={`−${formatCurrency(summary.withdrawalsPaid)}`}
          />
          <SplitRow
            label="Expenses reimbursed"
            value={`−${formatCurrency(summary.expensesReimbursed)}`}
          />
          <SplitRow
            label="Deposits held on open sessions"
            value={formatCurrency(summary.heldDeposits)}
          />
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <Card>
      <CardContent className="py-4">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="text-lg font-semibold tabular-nums">{formatCurrency(value)}</p>
      </CardContent>
    </Card>
  );
}

function SplitRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <span>{label}</span>
      <span className="font-medium">{value}</span>
    </div>
  );
}

/* ── Cash flow ────────────────────────────────────────────────────────────── */

function CashFlow() {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const range = {
    from: from ? new Date(`${from}T00:00:00`).toISOString() : undefined,
    to: to ? new Date(`${to}T23:59:59`).toISOString() : undefined,
  };
  const { data: entries = [] } = useQuery(cashFlowQueryOptions(range));
  const net = entries.reduce((acc, e) => acc + e.amount, 0);

  return (
    <div className="space-y-3">
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-3">
        <div className="lg:w-96">
          <DateRangeFields from={from} to={to} onFrom={setFrom} onTo={setTo} />
        </div>
        <Card className="lg:w-72">
          <CardContent className="py-3 flex justify-between text-sm">
            <span className="text-muted-foreground">Net cash movement</span>
            <span className={cn("font-semibold tabular-nums", net < 0 && "text-danger")}>
              {formatSigned(net)}
            </span>
          </CardContent>
        </Card>
      </div>

      {entries.length === 0 ? (
        <EmptyCard>No cash movement in this range</EmptyCard>
      ) : (
        <Responsive
          table={
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>When</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Who</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {entries.map((e) => (
                  <TableRow key={`${e.kind}-${e.id}`}>
                    <TableCell className="whitespace-nowrap text-muted-foreground">
                      {formatDateTime(e.at)}
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">{e.kind.replace("_", " ")}</Badge>
                    </TableCell>
                    <TableCell>{e.description}</TableCell>
                    <TableCell>{e.who ?? "—"}</TableCell>
                    <TableCell className="text-right font-semibold whitespace-nowrap tabular-nums">
                      {formatSigned(e.amount)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          }
          cards={entries.map((e) => (
            <Card key={`${e.kind}-${e.id}`}>
              <CardContent className="py-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-medium truncate">{e.description}</p>
                    <p className="text-xs text-muted-foreground">
                      {e.who ? `${e.who} • ` : ""}
                      {formatDateTime(e.at)}
                    </p>
                  </div>
                  <span className="font-semibold whitespace-nowrap tabular-nums">
                    {formatSigned(e.amount)}
                  </span>
                </div>
              </CardContent>
            </Card>
          ))}
        />
      )}
    </div>
  );
}

/* ── Shared ───────────────────────────────────────────────────────────────── */

function DateRangeFields({
  from,
  to,
  onFrom,
  onTo,
}: {
  from: string;
  to: string;
  onFrom: (v: string) => void;
  onTo: (v: string) => void;
}) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <div className="space-y-1">
        <Label htmlFor={`from-${from}`} className="text-xs">
          From
        </Label>
        <Input type="date" value={from} onChange={(e) => onFrom(e.target.value)} />
      </div>
      <div className="space-y-1">
        <Label className="text-xs">To</Label>
        <Input type="date" value={to} onChange={(e) => onTo(e.target.value)} />
      </div>
    </div>
  );
}

const DATASETS = [
  { key: "ledger", label: "Wallet ledger" },
  { key: "expenses", label: "Expenses" },
  { key: "withdrawals", label: "Payouts" },
  { key: "members", label: "Members" },
] as const;

function ExportSection() {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  function href(dataset: string) {
    const params = new URLSearchParams({ dataset });
    if (from) params.set("from", new Date(`${from}T00:00:00`).toISOString());
    if (to) params.set("to", new Date(`${to}T23:59:59`).toISOString());
    return `/api/admin/export?${params.toString()}`;
  }

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm">Export to Excel / Sheets</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 lg:flex lg:items-end lg:gap-6 lg:space-y-0">
        <div className="lg:w-96 lg:shrink-0">
          <DateRangeFields from={from} to={to} onFrom={setFrom} onTo={setTo} />
          <p className="text-xs text-muted-foreground mt-2">
            Leave dates empty to export everything. Member balances are always current.
          </p>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 lg:flex-1">
          {DATASETS.map((d) => (
            <a
              key={d.key}
              href={href(d.key)}
              download
              className="flex items-center justify-center gap-2 rounded-lg border p-3 text-sm font-medium hover:bg-muted transition-colors"
            >
              <Download className="h-4 w-4 text-brand-strong" />
              {d.label}
            </a>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
