import { useQuery } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { adminTopUpsQueryOptions } from "@/features/admin/server";
import { ExpenseActions } from "@/features/finance/expense-actions";
import { AddExpenseButton } from "@/features/finance/expense-form";
import { EXPENSE_CATEGORY_LABELS, expenseStatus } from "@/features/finance/format";
import { expensesQueryOptions } from "@/features/finance/server";
import { adminWithdrawalsQueryOptions } from "@/features/withdrawal/server";
import { formatCurrency, formatDateTime } from "@/lib/utils";

export function EmptyCard({ children }: { children: React.ReactNode }) {
  return (
    <Card>
      <CardContent className="py-8 text-center text-muted-foreground">{children}</CardContent>
    </Card>
  );
}

const STATUS_LABELS: Record<string, string> = {
  PENDING: "To review",
  CONFIRMED: "Paid",
  REJECTED: "Rejected",
  UNPAID: "Unpaid",
  PAID: "To reimburse",
  REIMBURSED: "Reimbursed",
};

/** Pink needs someone, grey is settled, rose failed. */
function StatusBadge({ status }: { status: string }) {
  const variant =
    status === "REJECTED"
      ? "destructive"
      : status === "CONFIRMED" || status === "REIMBURSED"
        ? "secondary"
        : "default";
  return <Badge variant={variant}>{STATUS_LABELS[status] ?? status}</Badge>;
}

/** Table on desktop, cards on mobile — same data, no horizontal scrolling on a phone. */
export function Responsive({ table, cards }: { table: React.ReactNode; cards: React.ReactNode }) {
  return (
    <>
      <div className="hidden lg:block">
        <Card>
          <CardContent className="p-0">{table}</CardContent>
        </Card>
      </div>
      <div className="lg:hidden space-y-3">{cards}</div>
    </>
  );
}

/* ── Expenses ─────────────────────────────────────────────────────────────── */

export function ExpensesTable() {
  const { data: expenses = [] } = useQuery(expensesQueryOptions());

  if (expenses.length === 0) {
    return (
      <div className="space-y-3">
        <div className="flex justify-end">
          <AddExpenseButton />
        </div>
        <EmptyCard>No expenses recorded yet</EmptyCard>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex justify-end">
        <AddExpenseButton />
      </div>

      <Responsive
        table={
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Recorded</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Detail</TableHead>
                <TableHead>Reimburse to</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {expenses.map((e) => {
                const status = expenseStatus(e);
                return (
                  <TableRow key={e.id}>
                    <TableCell className="whitespace-nowrap text-muted-foreground">
                      {formatDateTime(e.createdAt)}
                    </TableCell>
                    <TableCell className="font-medium">
                      {EXPENSE_CATEGORY_LABELS[e.category] ?? e.category}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {e.note ??
                        (e.session ? `Session ${formatDateTime(e.session.startTime)}` : "—")}
                    </TableCell>
                    <TableCell>{e.paidBy?.name ?? "—"}</TableCell>
                    <TableCell className="text-right font-semibold whitespace-nowrap">
                      {formatCurrency(e.amount)}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={status} />
                    </TableCell>
                    <TableCell>
                      <div className="flex justify-end">
                        <ExpenseActions expenseId={e.id} status={status} />
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        }
        cards={expenses.map((e) => {
          const status = expenseStatus(e);
          return (
            <Card key={e.id}>
              <CardContent className="py-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold">
                      {EXPENSE_CATEGORY_LABELS[e.category] ?? e.category}
                    </p>
                    <p className="text-xl font-semibold tabular-nums">{formatCurrency(e.amount)}</p>
                    {e.note && <p className="text-xs text-muted-foreground">{e.note}</p>}
                    {e.session && (
                      <p className="text-xs text-muted-foreground">
                        Session {formatDateTime(e.session.startTime)}
                      </p>
                    )}
                    {e.paidBy && (
                      <p className="text-xs text-muted-foreground">Reimburse to {e.paidBy.name}</p>
                    )}
                  </div>
                  <StatusBadge status={status} />
                </div>
                <ExpenseActions expenseId={e.id} status={status} />
              </CardContent>
            </Card>
          );
        })}
      />
    </div>
  );
}

/* ── Top-ups ──────────────────────────────────────────────────────────────── */

export function TopUpsTable() {
  const { data } = useQuery(adminTopUpsQueryOptions());
  const rows = data?.recent ?? [];

  if (rows.length === 0) return <EmptyCard>No top-up requests yet</EmptyCard>;

  return (
    <div className="space-y-3">
      <Responsive
        table={
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Requested</TableHead>
                <TableHead>Member</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Resolved</TableHead>
                <TableHead>Receipt</TableHead>
                <TableHead>Reason</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="whitespace-nowrap text-muted-foreground">
                    {formatDateTime(r.createdAt)}
                  </TableCell>
                  <TableCell className="font-medium">{r.user.name}</TableCell>
                  <TableCell className="text-right font-semibold whitespace-nowrap">
                    {formatCurrency(r.amount)}
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={r.status} />
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-muted-foreground">
                    {r.confirmedAt ? formatDateTime(r.confirmedAt) : "—"}
                  </TableCell>
                  <TableCell>
                    {r.receiptUrl ? (
                      <a
                        href={`/api/receipts/${r.id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-brand-strong underline"
                      >
                        View
                      </a>
                    ) : (
                      "—"
                    )}
                  </TableCell>
                  <TableCell className="text-muted-foreground">{r.rejectReason ?? "—"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        }
        cards={rows.map((r) => (
          <Card key={r.id}>
            <CardContent className="py-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-medium">{r.user.name}</p>
                  <p className="text-sm font-semibold">{formatCurrency(r.amount)}</p>
                  <p className="text-xs text-muted-foreground">{formatDateTime(r.createdAt)}</p>
                  {r.rejectReason && <p className="text-xs text-danger">{r.rejectReason}</p>}
                </div>
                <StatusBadge status={r.status} />
              </div>
            </CardContent>
          </Card>
        ))}
      />
    </div>
  );
}

/* ── Withdrawals ──────────────────────────────────────────────────────────── */

export function PayoutsTable() {
  const { data } = useQuery(adminWithdrawalsQueryOptions());
  const recent = data?.recent ?? [];

  if (recent.length === 0) return <EmptyCard>No payouts yet</EmptyCard>;

  return (
    <Responsive
      table={
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Requested</TableHead>
              <TableHead>Member</TableHead>
              <TableHead className="text-right">Amount</TableHead>
              <TableHead>Method</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Resolved</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {recent.map((r) => (
              <TableRow key={r.id}>
                <TableCell className="whitespace-nowrap text-muted-foreground">
                  {formatDateTime(r.createdAt)}
                </TableCell>
                <TableCell className="font-medium">{r.user.name}</TableCell>
                <TableCell className="text-right font-semibold whitespace-nowrap">
                  {formatCurrency(r.amount)}
                </TableCell>
                <TableCell>{r.paymentMethod ?? "—"}</TableCell>
                <TableCell>
                  <StatusBadge status={r.status} />
                </TableCell>
                <TableCell className="whitespace-nowrap text-muted-foreground">
                  {r.resolvedAt ? formatDateTime(r.resolvedAt) : "—"}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      }
      cards={recent.map((r) => (
        <Card key={r.id}>
          <CardContent className="py-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">{r.user.name}</p>
                <p className="text-sm">{formatCurrency(r.amount)}</p>
                <p className="text-xs text-muted-foreground">{formatDateTime(r.createdAt)}</p>
              </div>
              <StatusBadge status={r.status} />
            </div>
          </CardContent>
        </Card>
      ))}
    />
  );
}
