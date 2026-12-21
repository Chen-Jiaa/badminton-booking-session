import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { useAdminRefresh } from "@/features/admin/use-admin-refresh";
import { formatCurrency, formatSigned } from "@/lib/utils";
import { confirmTopUpFn, rejectTopUpFn } from "@/features/admin/server";

export function TopUpActions({
  requestId,
  memberName,
  amount,
  balance,
}: {
  requestId: string;
  memberName: string;
  amount: string;
  /** Their balance before this top-up. */
  balance: string;
}) {
  const [loading, setLoading] = useState(false);
  const [showRejectDialog, setShowRejectDialog] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const refresh = useAdminRefresh();

  async function handleConfirm() {
    setLoading(true);
    try {
      const result = await confirmTopUpFn({ data: { requestId } });
      if (result.type !== "SUCCESS") {
        toast.error("Couldn't approve it", {
          description: result.type === "BUSINESS_ERROR" ? result.code : undefined,
        });
        return;
      }
      toast.success(`${memberName}'s top-up approved`, {
        description: `${formatSigned(amount)} · balance ${formatCurrency(parseFloat(balance) + parseFloat(amount))}`,
      });
      await refresh();
    } catch {
      toast.error("Couldn't approve it");
    } finally {
      setLoading(false);
    }
  }

  async function handleReject() {
    if (!rejectReason.trim()) {
      toast.error("Please provide a reason");
      return;
    }
    setLoading(true);
    try {
      const result = await rejectTopUpFn({ data: { requestId, reason: rejectReason } });
      if (result.type !== "SUCCESS") throw new Error();
      toast.success("Top-up rejected");
      setShowRejectDialog(false);
      await refresh();
    } catch {
      toast.error("Failed to reject");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <div className="flex gap-2">
        <Button onClick={handleConfirm} disabled={loading} className="flex-1">
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Approve"}
        </Button>
        <Button
          variant="outline"
          onClick={() => setShowRejectDialog(true)}
          disabled={loading}
          className="flex-1"
        >
          Reject
        </Button>
      </div>

      <Dialog open={showRejectDialog} onOpenChange={setShowRejectDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject Top-Up</DialogTitle>
          </DialogHeader>
          <Input
            placeholder="Reason for rejection"
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowRejectDialog(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleReject} disabled={loading}>
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Reject"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
