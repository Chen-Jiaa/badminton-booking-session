import { createFileRoute, redirect } from "@tanstack/react-router";

// Moved to Money. Kept because push notifications already on people's phones link here.
export const Route = createFileRoute("/_console/admin/topups")({
  beforeLoad: () => {
    throw redirect({ to: "/admin/money" });
  },
});
