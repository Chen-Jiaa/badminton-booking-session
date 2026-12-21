import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Bell, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { profileQueryOptions } from "@/features/profile/server";
import { useEnableNotifications } from "@/features/profile/use-notifications";
import { pushSupported } from "@/lib/push-client";

/** "Turn on notifications", for people who can but haven't. */
export function NotificationsButton() {
  // Checked after mount so the server render and first client render match
  const [supported, setSupported] = useState(false);
  useEffect(() => setSupported(pushSupported()), []);
  const { data: profile } = useQuery(profileQueryOptions());
  const { loading, enable } = useEnableNotifications();
  if (!supported || !profile || profile.fcmToken) return null;

  return (
    <Button
      disabled={loading}
      onClick={async () => {
        if (await enable()) toast.success("Notifications on");
      }}
    >
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <>
          <Bell className="mr-2 h-4 w-4" aria-hidden />
          Turn on notifications
        </>
      )}
    </Button>
  );
}
