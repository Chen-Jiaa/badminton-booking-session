import { createFileRoute, redirect } from "@tanstack/react-router";
import { useSuspenseQueryDeferred } from "@/hooks/use-suspense-query-deferred";
import { useArrivals } from "@/hooks/use-arrivals";
import { walletQueryOptions } from "@/features/wallet/server";
import { EmptyState } from "@/components/empty-state";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn, formatCurrency, formatDateTime, formatSigned } from "@/lib/utils";
import { WithdrawalDialog } from "@/features/withdrawal/withdrawal-dialog";
import { HelpLink } from "@/features/faq/help-link";
import { TopUpDialog } from "@/features/topup/topup-dialog";
import { ReceiptText, TriangleAlert } from "lucide-react";
import type { Ledger } from "@/db/schema";

const LEDGER_LABELS: Record<Ledger["type"], string> = {
  TOPUP: "Top Up Success",
  SESSION_DEBIT: "Session Fee",
  MANUAL_ADJUST: "Adjustment",
  SESSION_DEPOSIT: "Session Deposit Held",
  SESSION_REFUND: "Session Deposit Refund",
  WITHDRAWAL: "Withdrawal Paid",
};

export const Route = createFileRoute("/_app/wallet")({
  beforeLoad: ({ context }) => {
    if (!context.user) throw redirect({ to: "/login" });
  },
  loader: ({ context: { queryClient } }) => queryClient.ensureQueryData(walletQueryOptions()),
  component: WalletPage,
});

function WalletPage() {
  const { data } = useSuspenseQueryDeferred(walletQueryOptions());
  const { balance, pendingWithdrawalTotal, timeline } = data;
  // A request you just submitted (or one that just got approved) rises into the history
  const arrived = useArrivals(timeline.map(timelineKey));

  const balanceNum = parseFloat(balance);
  const pendingWithdrawalNum = parseFloat(pendingWithdrawalTotal);
  const availableNum = balanceNum - pendingWithdrawalNum;
  const hasPendingWithdrawal = pendingWithdrawalNum > 0;
  const isNegative = balanceNum < 0;
  const isNew = balanceNum === 0 && timeline.length === 0;
  const isLowBalance = !isNegative && balanceNum < 20;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">
            Current Balance
          </CardTitle>
          <HelpLink q="topup" label="How wallet top-ups work" className="-my-1 -mr-1" />
        </CardHeader>
        <CardContent>
          <p
            className={cn(
              "text-4xl font-bold tabular-nums tracking-tight",
              isNegative && "text-danger",
            )}
          >
            {isNegative ? formatSigned(balanceNum) : formatCurrency(balanceNum)}
          </p>
          {hasPendingWithdrawal && (
            <p className="mt-1.5 text-sm text-muted-foreground tabular-nums">
              {formatCurrency(pendingWithdrawalNum)} on hold for withdrawal ·{" "}
              <span className="font-medium text-foreground">
                {formatCurrency(availableNum)} available
              </span>
            </p>
          )}
          {!hasPendingWithdrawal && isNew && (
            <p className="mt-1.5 text-sm text-muted-foreground">
              Top up to join your first game. Joining holds a deposit from your wallet.
            </p>
          )}
          {!hasPendingWithdrawal && !isNew && isLowBalance && (
            <p className="mt-3 flex items-center gap-2 rounded-xl bg-brand-soft px-3 py-2.5 text-sm font-medium text-brand-strong">
              <TriangleAlert className="h-4 w-4 shrink-0" aria-hidden />
              Running low. Top up to keep playing.
            </p>
          )}
          <div className="mt-6 grid grid-cols-2 gap-3">
            <TopUpDialog className="h-11 w-full" />
            <WithdrawalDialog balance={balanceNum} className="h-11 w-full" />
          </div>
        </CardContent>
      </Card>

      <div>
        <h2 className="mb-3 font-semibold">Transaction History</h2>
        {timeline.length === 0 ? (
          <EmptyState icon={ReceiptText} title="No transactions yet">
            Top-ups, deposits and session fees will show here.
          </EmptyState>
        ) : (
          <Card className="overflow-hidden shadow-none">
            <div className="divide-y divide-border">
              {timeline.map((item) => {
                if (item.kind === "topup") {
                  const req = item.data;
                  const isPending = req.status === "PENDING";
                  return (
                    <TransactionRow
                      key={timelineKey(item)}
                      className={arrived.has(timelineKey(item)) ? "rise-in" : undefined}
                      tone={isPending ? "pending" : "rejected"}
                      title={isPending ? "Top Up Pending" : "Top Up Rejected"}
                      subtitle={formatDateTime(req.createdAt)}
                      note={
                        !isPending && req.rejectReason ? `Reason: ${req.rejectReason}` : undefined
                      }
                      amount={formatSigned(req.amount)}
                    />
                  );
                }

                if (item.kind === "withdrawal") {
                  const req = item.data;
                  const isPending = req.status === "PENDING";
                  return (
                    <TransactionRow
                      key={timelineKey(item)}
                      className={arrived.has(timelineKey(item)) ? "rise-in" : undefined}
                      tone={isPending ? "pending" : "rejected"}
                      title={isPending ? "Withdrawal Pending" : "Withdrawal Rejected"}
                      subtitle={formatDateTime(req.createdAt)}
                      note={
                        !isPending && req.rejectReason ? `Reason: ${req.rejectReason}` : undefined
                      }
                      amount={formatSigned(-parseFloat(req.amount))}
                    />
                  );
                }

                const entry = item.data;
                const amount = parseFloat(entry.amount);

                return (
                  <TransactionRow
                    key={timelineKey(item)}
                    className={arrived.has(timelineKey(item)) ? "rise-in" : undefined}
                    title={LEDGER_LABELS[entry.type as Ledger["type"]]}
                    subtitle={formatDateTime(entry.createdAt)}
                    note={entry.type !== "TOPUP" && entry.note ? entry.note : undefined}
                    amount={formatSigned(amount)}
                    balanceAfter={formatCurrency(entry.balanceAfter)}
                  />
                );
              })}
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}

function timelineKey(item: { kind: string; data: { id: string } }) {
  return `${item.kind}-${item.data.id}`;
}

type TransactionTone = "settled" | "pending" | "rejected";

function TransactionRow({
  tone = "settled",
  title,
  subtitle,
  note,
  amount,
  balanceAfter,
  className,
}: {
  tone?: TransactionTone;
  title: string;
  subtitle: string;
  note?: string;
  amount: string;
  balanceAfter?: string;
  className?: string;
}) {
  const pending = tone === "pending";
  const rejected = tone === "rejected";
  return (
    <div className={cn("flex items-start gap-3 px-4 py-3", pending && "bg-brand-soft", className)}>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium">{title}</p>
        <p className="text-xs text-muted-foreground">
          {subtitle}
          {pending && " · waiting for admin"}
        </p>
        {note && (
          <p className={cn("mt-0.5 text-xs", rejected ? "text-danger" : "text-muted-foreground")}>
            {note}
          </p>
        )}
      </div>
      <div className="shrink-0 text-right tabular-nums">
        <p
          className={cn(
            "text-sm font-semibold",
            pending && "text-brand-strong",
            rejected && "text-muted-foreground line-through",
          )}
        >
          {amount}
        </p>
        {balanceAfter && <p className="text-xs text-muted-foreground">{balanceAfter}</p>}
      </div>
    </div>
  );
}
