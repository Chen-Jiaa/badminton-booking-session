import { useLocation } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { WifiOff } from "lucide-react";
import { useOnline } from "@/hooks/use-online";
import { formatClock } from "@/lib/utils";

/** Says what you're looking at is the last copy that loaded, and how old it is. */
export function OfflineBanner() {
  const online = useOnline();
  const queryClient = useQueryClient();
  const { pathname } = useLocation();
  if (online) return null;

  const [key, what] = pathname.startsWith("/wallet")
    ? ["wallet", "your wallet"]
    : ["sessions", "sessions"];
  // Admin pages mix several lists, each with its own age
  const loadedAt = pathname.startsWith("/admin")
    ? undefined
    : queryClient.getQueryState([key])?.dataUpdatedAt;
  return (
    <div role="status" className="border-b bg-muted px-4 py-2.5 text-sm font-medium">
      <p className="mx-auto flex max-w-lg items-center gap-2">
        <WifiOff className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
        You&rsquo;re offline.
        {loadedAt ? ` Showing ${what} from ${formatClock(new Date(loadedAt))}.` : ""}
      </p>
    </div>
  );
}
