import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronRight, Wallet } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { FilterChips } from "@/components/filter-chips";
import { adminTopUpsQueryOptions } from "@/features/admin/server";
import { ApproveAllTopUps, TopUpCard, WithdrawalCard } from "@/features/finance/review-cards";
import { expensesQueryOptions, financeSummaryQueryOptions } from "@/features/finance/server";
import { ExpensesTable, PayoutsTable, TopUpsTable } from "@/features/finance/tables";
import { adminWithdrawalsQueryOptions } from "@/features/withdrawal/server";
import { useSuspenseQueryDeferred } from "@/hooks/use-suspense-query-deferred";
import { cn, formatCurrency, formatSigned } from "@/lib/utils";

const VIEWS = ["review", "topups", "payouts", "expenses"] as const;
type View = (typeof VIEWS)[number];

export const Route = createFileRoute("/_console/admin/money")({
  validateSearch: (search: Record<string, unknown>): { show?: View } => {
    const show = VIEWS.find((v) => v === search.show);
    return show ? { show } : {};
  },
  loader: ({ context: { queryClient } }) =>
    Promise.all([
      queryClient.ensureQueryData(expensesQueryOptions()),
      queryClient.ensureQueryData(adminTopUpsQueryOptions()),
      queryClient.ensureQueryData(adminWithdrawalsQueryOptions()),
      queryClient.ensureQueryData(financeSummaryQueryOptions()),
    ]),
  component: MoneyPage,
});

function MoneyPage() {
  const { data: topups } = useSuspenseQueryDeferred(adminTopUpsQueryOptions());
  const { data: withdrawals } = useSuspenseQueryDeferred(adminWithdrawalsQueryOptions());
  const { data: summary } = useSuspenseQueryDeferred(financeSummaryQueryOptions());
  const { show: view = "review" } = Route.useSearch();
  const navigate = Route.useNavigate();

  const waiting = topups.pending.length + withdrawals.pending.length;
  const withReceipt = topups.pending.filter((t) => t.receiptUrl);

  return (
    <div className="space-y-3.5">
      <h1 className="text-xl font-bold lg:text-[28px] lg:leading-9">Money</h1>

      {summary && (
        <Link
          to="/admin/finance"
          className="flex items-center gap-3 rounded-2xl border bg-card px-4 py-3.5 transition-colors hover:bg-muted/50 active:bg-muted lg:max-w-md"
        >
          <span className="min-w-0 flex-1">
            <span className="block text-[13px] text-muted-foreground">
              {summary.trueSurplus < 0 ? "Shortfall" : "Surplus"}
            </span>
            <span
              className={cn(
                "block text-[22px] leading-7 font-semibold tabular-nums",
                summary.trueSurplus < 0 && "text-danger",
              )}
            >
              {formatSigned(summary.trueSurplus)}
            </span>
            <span className="block text-xs text-muted-foreground">
              Cash {formatCurrency(summary.clubCash)} · Owed to members{" "}
              {formatCurrency(summary.memberLiability)}
            </span>
          </span>
          <ChevronRight className="h-4 w-4 text-muted-foreground" aria-hidden />
        </Link>
      )}

      <FilterChips
        label="Show"
        value={view}
        onChange={(next) => navigate({ search: { show: next }, replace: true })}
        options={[
          { value: "review", label: "To review", count: waiting, todo: true },
          { value: "topups", label: "Top-ups" },
          { value: "payouts", label: "Payouts" },
          { value: "expenses", label: "Expenses" },
        ]}
      />

      {view === "topups" && <TopUpsTable />}
      {view === "payouts" && <PayoutsTable />}
      {view === "expenses" && <ExpensesTable />}
      {view === "review" &&
        (waiting === 0 ? (
          <EmptyState icon={Wallet} title="Nothing to review">
            New top-ups and withdrawal requests show up here.
          </EmptyState>
        ) : (
          <>
            {withReceipt.length > 1 && <ApproveAllTopUps topups={withReceipt} />}
            <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-3.5 sm:grid-cols-2 xl:grid-cols-3">
              {topups.pending.map((req) => (
                <TopUpCard key={req.id} req={req} />
              ))}
              {withdrawals.pending.map((req) => (
                <WithdrawalCard key={req.id} req={req} />
              ))}
            </div>
          </>
        ))}
    </div>
  );
}
