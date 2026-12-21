import { useState } from "react";
import { ArrowRight, ImageIcon, ImageOff, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { confirmTopUpFn, type fetchAdminTopUpsFn } from "@/features/admin/server";
import { TopUpActions } from "@/features/admin/topup-actions";
import { useAdminRefresh } from "@/features/admin/use-admin-refresh";
import { WithdrawalActions } from "@/features/finance/withdrawal-actions";
import type { fetchAdminWithdrawalsFn } from "@/features/withdrawal/server";
import { formatCurrency, formatSigned, formatWhen } from "@/lib/utils";

export type TopUp = Awaited<ReturnType<typeof fetchAdminTopUpsFn>>["pending"][number];
export type Withdrawal = Awaited<ReturnType<typeof fetchAdminWithdrawalsFn>>["pending"][number];

const receiptBox =
  "flex h-[72px] w-14 shrink-0 flex-col items-center justify-center gap-1 rounded-lg bg-muted text-center text-[10px] leading-tight text-muted-foreground";

export function TopUpCard({ req }: { req: TopUp }) {
  return (
    <article className="space-y-3 rounded-2xl border bg-card p-4">
      <div className="flex gap-3">
        {req.receiptUrl ? (
          <a
            href={`/api/receipts/${req.id}`}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`View ${req.user.name}'s receipt`}
            className={`${receiptBox} transition-colors hover:text-foreground`}
          >
            <ImageIcon className="h-[18px] w-[18px]" aria-hidden />
            Receipt
          </a>
        ) : (
          <span className={receiptBox}>
            <ImageOff className="h-[18px] w-[18px]" aria-hidden />
            No receipt
          </span>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex justify-between gap-2 text-[15px]">
            <p className="truncate font-semibold">{req.user.name}</p>
            <p className="shrink-0 font-medium tabular-nums">{formatSigned(req.amount)}</p>
          </div>
          <p className="text-xs text-muted-foreground">Top-up · {formatWhen(req.createdAt)}</p>
          <p className="mt-1.5 flex flex-wrap items-center gap-x-1 text-[13px] tabular-nums">
            Balance {formatCurrency(req.user.balance)}
            <ArrowRight className="h-3 w-3" aria-label="becomes" />
            <span className="font-medium">
              {formatCurrency(parseFloat(req.user.balance) + parseFloat(req.amount))}
            </span>
          </p>
        </div>
      </div>
      <TopUpActions
        requestId={req.id}
        memberName={req.user.name}
        amount={req.amount}
        balance={req.user.balance}
      />
    </article>
  );
}

export function WithdrawalCard({ req }: { req: Withdrawal }) {
  const payTo =
    req.paymentMethod === "DUITNOW"
      ? `DuitNow · ${req.duitnowPhone ?? "—"}`
      : `${req.bankName ?? "Bank"} · ${req.accountNumber ?? "—"}`;
  return (
    <article className="space-y-2.5 rounded-2xl border bg-card p-4">
      <div className="flex justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-[15px] font-semibold">{req.user.name}</p>
          <p className="text-xs text-muted-foreground">Withdrawal · {formatWhen(req.createdAt)}</p>
        </div>
        <p className="shrink-0 text-[15px] font-medium tabular-nums">
          {formatSigned(-parseFloat(req.amount))}
        </p>
      </div>
      <div className="rounded-lg bg-muted px-3 py-2.5 text-[13px] break-words">
        <p>Pay to {payTo}</p>
        {req.note && <p className="text-muted-foreground">&ldquo;{req.note}&rdquo;</p>}
      </div>
      <WithdrawalActions requestId={req.id} />
    </article>
  );
}

/** Every waiting top-up that came with a receipt, approved in one go. There's no undo, so it asks first. */
export function ApproveAllTopUps({ topups }: { topups: TopUp[] }) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const refresh = useAdminRefresh();
  const total = topups.reduce((sum, t) => sum + parseFloat(t.amount), 0);
  const label = topups.length === 2 ? "Approve both" : `Approve all ${topups.length}`;

  async function approveAll() {
    setLoading(true);
    const failed: string[] = [];
    // One at a time: each approval also writes a row to the Google Sheet
    for (const t of topups) {
      const ok = await confirmTopUpFn({ data: { requestId: t.id } }).then(
        (r) => r.type === "SUCCESS",
        () => false,
      );
      if (!ok) failed.push(t.user.name);
    }
    await refresh();
    setLoading(false);
    setOpen(false);
    const done = topups.length - failed.length;
    if (failed.length > 0) {
      toast.error(`Couldn't approve ${failed.join(", ")}`, {
        description: done > 0 ? `${done} approved. Check the rest below.` : undefined,
      });
    } else {
      toast.success(`${done} top-ups approved`, { description: formatSigned(total) });
    }
  }

  return (
    <div className="flex items-center justify-between gap-3">
      <p className="text-[13px] text-muted-foreground">{topups.length} top-ups with receipts</p>
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
        {label}
      </Button>
      <Dialog open={open} onOpenChange={(next) => !loading && setOpen(next)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Approve {topups.length} top-ups?</DialogTitle>
            <DialogDescription>
              {formatCurrency(total)} goes into their wallets. Check the receipts first: this
              can&rsquo;t be undone.
            </DialogDescription>
          </DialogHeader>
          <ul className="max-h-60 divide-y overflow-y-auto text-sm">
            {topups.map((t) => (
              <li key={t.id} className="flex justify-between gap-3 py-2.5">
                <span className="truncate">{t.user.name}</span>
                <span className="font-medium tabular-nums">{formatSigned(t.amount)}</span>
              </li>
            ))}
          </ul>
          <DialogFooter>
            <Button variant="outline" disabled={loading} onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button disabled={loading} onClick={approveAll}>
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : label}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
