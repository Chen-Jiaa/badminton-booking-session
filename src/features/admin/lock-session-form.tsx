import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { Lock, Loader2 } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { useAdminRefresh } from "@/features/admin/use-admin-refresh";
import { lockSessionFn, memberNamesQueryOptions } from "@/features/admin/server";

const CLUB_STOCK = "CLUB_STOCK";

interface LockSessionFormProps {
  sessionId: string;
  courts: number;
  costPerCourt: number;
  playerCount: number;
}

export function LockSessionForm({
  sessionId,
  courts,
  costPerCourt,
  playerCount,
}: LockSessionFormProps) {
  const [shuttleCost, setShuttleCost] = useState("0");
  const [shuttleCount, setShuttleCount] = useState("0");
  const [supplier, setSupplier] = useState<string>(CLUB_STOCK);
  const [charge, setCharge] = useState("");
  const [loading, setLoading] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const refresh = useAdminRefresh();
  const { data: members = [] } = useQuery(memberNamesQueryOptions());

  const parsedShuttleCost = parseFloat(shuttleCost) || 0;
  const parsedShuttleCount = parseInt(shuttleCount, 10) || 0;
  const courtCost = courts * costPerCourt;
  const totalCost = courtCost + parsedShuttleCost;
  const calculatedPerPlayer = playerCount > 0 ? totalCost / playerCount : 0;
  const roundedUp = Math.ceil(calculatedPerPlayer);
  // Blank = charge the worked-out share; a number = the host's own (rounded) amount
  const override = charge.trim() === "" ? null : parseFloat(charge);
  const overrideInvalid = override !== null && (!Number.isFinite(override) || override < 0);
  const costPerPlayer = override !== null && !overrideInvalid ? override : calculatedPerPlayer;
  // Positive = the club collects more than the session cost
  const difference = costPerPlayer * playerCount - totalCost;

  async function handleLock() {
    setLoading(true);
    try {
      const result = await lockSessionFn({
        data: {
          sessionId,
          shuttleCount: parsedShuttleCount,
          shuttleCost: parsedShuttleCost,
          shuttleSupplierId: supplier === CLUB_STOCK ? null : supplier,
          chargePerPlayer: override !== null && !overrideInvalid ? override : null,
        },
      });
      if (result.type !== "SUCCESS") {
        throw new Error(
          result.type === "BUSINESS_ERROR" ? result.code : "Failed to finalize session",
        );
      }
      toast.success("Session finalized and costs deducted");
      setConfirming(false);
      await refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to finalize session");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label htmlFor="shuttleCount">Shuttles Used</Label>
          <Input
            id="shuttleCount"
            type="number"
            inputMode="numeric"
            step="1"
            min="0"
            value={shuttleCount}
            onChange={(e) => setShuttleCount(e.target.value)}
            className="mt-1"
            placeholder="0"
          />
        </div>
        <div>
          <Label htmlFor="shuttleCost">Total Shuttle Cost (RM)</Label>
          <Input
            id="shuttleCost"
            type="number"
            inputMode="decimal"
            step="0.01"
            min="0"
            value={shuttleCost}
            onChange={(e) => setShuttleCost(e.target.value)}
            className="mt-1"
            placeholder="0.00"
          />
        </div>
      </div>

      {parsedShuttleCost > 0 && (
        <div>
          <Label>Shuttles supplied by</Label>
          <Select value={supplier} onValueChange={setSupplier}>
            <SelectTrigger className="mt-1">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={CLUB_STOCK}>Club stock (already purchased)</SelectItem>
              {members.map((m) => (
                <SelectItem key={m.id} value={m.id}>
                  {m.name} — brought their own
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground mt-1">
            {supplier === CLUB_STOCK
              ? "Players are charged, and it counts against shuttles already bought for the club."
              : "Recorded as money they're owed back."}
          </p>
        </div>
      )}

      <div className="bg-muted rounded-lg p-4 space-y-2">
        <div className="flex justify-between text-sm">
          <span>
            Court cost ({courts} × {formatCurrency(costPerCourt)})
          </span>
          <span>{formatCurrency(courtCost)}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span>Shuttle cost{parsedShuttleCount > 0 ? ` (${parsedShuttleCount})` : ""}</span>
          <span>{formatCurrency(parsedShuttleCost)}</span>
        </div>
        <div className="flex justify-between font-medium border-t pt-2">
          <span>Total</span>
          <span>{formatCurrency(totalCost)}</span>
        </div>
        <div className="flex justify-between text-sm text-muted-foreground">
          <span>Worked out per player ({playerCount} players)</span>
          <span>{formatCurrency(calculatedPerPlayer)}</span>
        </div>
        <div className="flex justify-between text-brand-strong font-semibold">
          <span>Charging each player</span>
          <span>{formatCurrency(costPerPlayer)}</span>
        </div>
        {Math.abs(difference) >= 0.005 && (
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>{difference > 0 ? "Club collects extra" : "Club absorbs"}</span>
            <span>{formatCurrency(Math.abs(difference))}</span>
          </div>
        )}
      </div>

      <div>
        <Label htmlFor="chargePerPlayer">Charge per player (RM), optional</Label>
        <div className="mt-1 flex gap-2">
          <Input
            id="chargePerPlayer"
            type="number"
            inputMode="decimal"
            step="0.01"
            min="0"
            value={charge}
            onChange={(e) => setCharge(e.target.value)}
            placeholder={calculatedPerPlayer.toFixed(2)}
          />
          {playerCount > 0 && roundedUp !== calculatedPerPlayer && (
            <Button
              type="button"
              variant="outline"
              className="shrink-0"
              onClick={() => setCharge(String(roundedUp))}
            >
              Round up to {formatCurrency(roundedUp)}
            </Button>
          )}
        </div>
        <p className="text-xs text-muted-foreground mt-1">
          Leave blank to charge the worked-out share. Whatever you enter is what every player pays.
        </p>
      </div>

      <Button
        onClick={() => setConfirming(true)}
        className="w-full"
        disabled={loading || playerCount === 0 || overrideInvalid}
      >
        <Lock className="h-4 w-4 mr-2" />
        Finalize Session &amp; Deduct from Balances
      </Button>

      {/* Charging everyone can't be undone, so say exactly what will happen first */}
      <Dialog open={confirming} onOpenChange={(open) => !loading && setConfirming(open)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              Charge {playerCount} player{playerCount === 1 ? "" : "s"}{" "}
              {formatCurrency(costPerPlayer)} each?
            </DialogTitle>
            <DialogDescription>
              Deposits already paid count towards it and the rest comes out of their wallets. The
              session locks and this can&rsquo;t be undone.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1 rounded-lg bg-muted p-3 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Courts</span>
              <span>{formatCurrency(courtCost)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">
                Shuttles{parsedShuttleCount > 0 ? ` (${parsedShuttleCount})` : ""}
              </span>
              <span>{formatCurrency(parsedShuttleCost)}</span>
            </div>
            <div className="flex justify-between border-t pt-1 font-medium">
              <span>Total</span>
              <span>{formatCurrency(totalCost)}</span>
            </div>
            {override !== null && Math.abs(difference) >= 0.005 && (
              <div className="flex justify-between text-muted-foreground">
                <span>{difference > 0 ? "Club collects extra" : "Club absorbs"}</span>
                <span>{formatCurrency(Math.abs(difference))}</span>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" disabled={loading} onClick={() => setConfirming(false)}>
              Go back
            </Button>
            <Button variant="brand" disabled={loading} onClick={handleLock}>
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Finalizing...
                </>
              ) : (
                `Charge ${formatCurrency(costPerPlayer)} each`
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
