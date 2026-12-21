import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/_console/admin/")({
  beforeLoad: () => {
    throw redirect({ to: "/admin/today" });
  },
});
