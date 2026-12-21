import { useEffect } from "react";
import { createFileRoute, Outlet, useLocation } from "@tanstack/react-router";
import { currentUserQueryOptions } from "@/features/auth/server";
import { useSuspenseQueryDeferred } from "@/hooks/use-suspense-query-deferred";
import { Header } from "@/components/header";
import { BottomNav } from "@/components/bottom-nav";
import { OfflineBanner } from "@/components/offline-banner";
import { rememberPlayerTab } from "@/lib/last-player-tab";
import { walletQueryOptions } from "@/features/wallet/server";
import { sessionsQueryOptions } from "@/features/sessions/server";
import { profileQueryOptions } from "@/features/profile/server";

export const Route = createFileRoute("/_app")({
  beforeLoad: ({ context: { queryClient } }) =>
    queryClient.ensureQueryData(currentUserQueryOptions()).then((user) => ({ user })),
  loader: ({ context: { queryClient } }) => {
    queryClient.prefetchQuery(walletQueryOptions());
    queryClient.prefetchQuery(sessionsQueryOptions());
    queryClient.prefetchQuery(profileQueryOptions());
  },
  component: DashboardLayout,
});

function DashboardLayout() {
  const { data: user } = useSuspenseQueryDeferred(currentUserQueryOptions());
  const { pathname } = useLocation();
  useEffect(() => rememberPlayerTab(pathname), [pathname]);

  return (
    <div className="min-h-dvh" style={{ paddingBottom: "calc(var(--nav-clear) + 1rem)" }}>
      <Header user={user} />
      <OfflineBanner />
      <main className="container mx-auto max-w-lg px-4 py-6">
        <Outlet />
      </main>
      <BottomNav
        isAdmin={user?.role === "ADMIN"}
        adminTodoCount={user?.adminTodoCount}
        pendingMatchesCount={user?.pendingMatchesCount}
      />
    </div>
  );
}
