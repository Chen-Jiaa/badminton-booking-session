import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { ChevronLeft, Loader2, MapPin, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { courtsQueryOptions, createCourtFn, deleteCourtFn } from "@/features/admin/server";
import { useSuspenseQueryDeferred } from "@/hooks/use-suspense-query-deferred";

export const Route = createFileRoute("/_console/admin/courts")({
  loader: ({ context: { queryClient } }) => queryClient.ensureQueryData(courtsQueryOptions()),
  component: CourtsPage,
});

function CourtsPage() {
  const { data: courts } = useSuspenseQueryDeferred(courtsQueryOptions());
  const queryClient = useQueryClient();
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [removing, setRemoving] = useState<(typeof courts)[number] | null>(null);

  async function run(action: () => Promise<{ type: string }>, done: string) {
    setBusy(true);
    try {
      const result = await action();
      if (result.type !== "SUCCESS") throw new Error();
      toast.success(done);
      await queryClient.invalidateQueries({ queryKey: ["courts"] });
      return true;
    } catch {
      toast.error("That didn't work. Try again.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="max-w-xl space-y-4">
      <div>
        <Link
          to="/admin/today"
          className="-ml-1 inline-flex h-11 items-center gap-1 pr-2 text-sm font-medium text-brand-strong"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden />
          Today
        </Link>
        <h1 className="text-xl font-bold lg:text-[28px] lg:leading-9">Courts and venues</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          The places hosts can pick when they post a session.
        </p>
      </div>

      {courts.length === 0 ? (
        <EmptyState icon={MapPin} title="No venues yet">
          Add one below with its Google Maps link.
        </EmptyState>
      ) : (
        <ul className="divide-y overflow-hidden rounded-2xl border bg-card">
          {courts.map((court) => (
            <li key={court.id} className="flex items-center gap-1 pr-1.5">
              <a
                href={court.mapUrl}
                target="_blank"
                rel="noreferrer"
                className="flex min-h-13 min-w-0 flex-1 items-center gap-3 py-2 pl-4 text-[15px]"
              >
                <MapPin className="h-[18px] w-[18px] shrink-0 text-muted-foreground" aria-hidden />
                <span className="truncate">{court.name}</span>
              </a>
              <Button
                variant="ghost"
                size="icon"
                className="h-11 w-11 text-muted-foreground"
                aria-label={`Remove ${court.name}`}
                onClick={() => setRemoving(court)}
              >
                <Trash2 className="h-4 w-4" aria-hidden />
              </Button>
            </li>
          ))}
        </ul>
      )}

      <form
        className="space-y-2"
        onSubmit={async (e) => {
          e.preventDefault();
          if (await run(() => createCourtFn({ data: { mapUrl: url.trim() } }), "Venue added")) {
            setUrl("");
          }
        }}
      >
        <Label htmlFor="venue-url">Add a venue</Label>
        <div className="flex gap-2">
          <Input
            id="venue-url"
            type="url"
            required
            placeholder="Google Maps link"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
          />
          <Button type="submit" disabled={busy || !url.trim()}>
            {busy && !removing ? <Loader2 className="h-4 w-4 animate-spin" /> : "Add"}
          </Button>
        </div>
      </form>

      <Dialog open={!!removing} onOpenChange={(open) => !open && !busy && setRemoving(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Remove {removing?.name}?</DialogTitle>
            <DialogDescription>
              Hosts can&rsquo;t pick it for new sessions. Sessions already posted there keep it.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" disabled={busy} onClick={() => setRemoving(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={busy}
              onClick={async () => {
                if (!removing) return;
                const courtId = removing.id;
                if (await run(() => deleteCourtFn({ data: { courtId } }), "Venue removed")) {
                  setRemoving(null);
                }
              }}
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Remove"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
