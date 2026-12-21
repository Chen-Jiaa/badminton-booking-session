import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { TopUpDialog } from "@/features/topup/topup-dialog";
import { formatCurrency } from "@/lib/utils";

/** Shown when a join needs more than the wallet holds: the sums, then straight to a top-up. */
export function NoBalanceSheet({
  open,
  onOpenChange,
  deposit,
  balance,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  deposit: number;
  balance: number;
}) {
  const [showTopUp, setShowTopUp] = useState(false);
  const short = Math.max(0, deposit - balance);

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent>
          <DialogHeader className="text-left">
            <DialogTitle>Not enough balance</DialogTitle>
            <DialogDescription>Top up your wallet to join this session.</DialogDescription>
          </DialogHeader>
          <dl className="divide-y rounded-2xl border text-sm tabular-nums">
            {[
              ["Deposit to join", deposit, ""],
              ["Your wallet", balance, ""],
              ["Short by", short, "font-semibold text-danger"],
            ].map(([label, amount, tone]) => (
              <div key={label} className={`flex justify-between px-4 py-3 ${tone}`}>
                <dt>{label}</dt>
                <dd className="font-semibold">{formatCurrency(amount)}</dd>
              </div>
            ))}
          </dl>
          <div className="flex flex-col gap-2">
            <Button
              size="cta"
              onClick={() => {
                onOpenChange(false);
                setShowTopUp(true);
              }}
            >
              Top up
            </Button>
            <Button size="cta" variant="ghost" onClick={() => onOpenChange(false)}>
              Not now
            </Button>
          </div>
        </DialogContent>
      </Dialog>
      {/* Whole ringgit, since the top-up form takes round amounts */}
      <TopUpDialog open={showTopUp} onOpenChange={setShowTopUp} initialAmount={Math.ceil(short)} />
    </>
  );
}
