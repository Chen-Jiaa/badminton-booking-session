import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { subscribeToPush } from "@/lib/push-client";
import { savePushSubscriptionFn } from "@/features/profile/server";

/** Asks for permission and saves this phone for alerts. `enable` resolves true once they're really on. */
export function useEnableNotifications() {
  const queryClient = useQueryClient();
  const [loading, setLoading] = useState(false);

  async function enable(): Promise<boolean> {
    setLoading(true);
    try {
      const subscription = await subscribeToPush();
      if (!subscription) {
        toast.error("Notifications not enabled", {
          description: "Allow them for this app in your phone's settings, then try again.",
        });
        return false;
      }
      await savePushSubscriptionFn({ data: { subscription } });
      await queryClient.invalidateQueries({ queryKey: ["profile"] });
      return true;
    } catch {
      toast.error("Couldn't enable notifications");
      return false;
    } finally {
      setLoading(false);
    }
  }

  return { loading, enable };
}
