import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Shield } from "lucide-react";
import {
  AdminSidebar,
  AdminTabBar,
  SwitchToPlaying,
  type AdminCounts,
} from "@/components/admin-nav";
import { OfflineBanner } from "@/components/offline-banner";
import { adminTodo } from "@/features/admin/todo";
import { currentUserQueryOptions } from "@/features/auth/server";
import { adminSessionsQueryOptions, adminTopUpsQueryOptions } from "@/features/admin/server";
import { adminWithdrawalsQueryOptions } from "@/features/withdrawal/server";
import { memberDirectoryQueryOptions } from "@/features/members/server";

/**
 * Admin mode. A sibling of `_app` rather than a route inside it: phones get their own
 * header and glass tab bar, desktop gets a sidebar and room for tables.
 */
export const Route = createFileRoute("/_console")({
  beforeLoad: async ({ context: { queryClient } }) => {
    const user = await queryClient.ensureQueryData(currentUserQueryOptions());
    if (user?.role !== "ADMIN") throw redirect({ to: "/" });
    return { user };
  },
  // The nav counts come from these lists. Wait only when one isn't cached yet: moving
  // between tabs then never waits on the network, and useQuery refreshes stale lists
  // in the background. No finance summary here: on the server even an unawaited
  // prefetch holds the page open until it finishes, and the pages that show it load it.
  loader: ({ context: { queryClient } }) =>
    Promise.all([
      queryClient.ensureQueryData(adminSessionsQueryOptions()),
      queryClient.ensureQueryData(adminTopUpsQueryOptions()),
      queryClient.ensureQueryData(adminWithdrawalsQueryOptions()),
      queryClient.ensureQueryData(memberDirectoryQueryOptions()),
    ]).catch(() => {
      // A list that failed shows its error on its own page; the nav goes without counts
    }),
  component: AdminLayout,
});

function AdminLayout() {
  const { data: sessions } = useQuery(adminSessionsQueryOptions());
  const { data: topups } = useQuery(adminTopUpsQueryOptions());
  const { data: withdrawals } = useQuery(adminWithdrawalsQueryOptions());
  const { data: members } = useQuery(memberDirectoryQueryOptions());
  // A list that failed to load shows its error on its own page; the nav just has no counts
  const counts: AdminCounts =
    sessions && topups && withdrawals && members
      ? adminTodo({ sessions, topups, withdrawals, members }).counts
      : { total: 0, sessions: 0, money: 0, members: 0 };

  return (
    <div className="min-h-dvh lg:flex">
      <AdminSidebar counts={counts} />
      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-40 flex h-14 items-center justify-between border-b border-border-chrome bg-black pr-3 pl-4 text-white lg:hidden">
          <div className="flex items-center gap-2">
            <Shield className="h-[18px] w-[18px]" aria-hidden />
            <span className="text-[15px] font-semibold">Admin</span>
            <span className="text-[13px] text-white/65 max-[360px]:hidden">SS Badminton</span>
          </div>
          <SwitchToPlaying className="h-9 border-white/30 hover:bg-white/10" />
        </header>
        <OfflineBanner />
        <main className="mx-auto max-w-6xl px-4 pt-5 pb-[calc(var(--nav-clear)+1rem)] lg:px-10 lg:py-8">
          <Outlet />
        </main>
      </div>
      <AdminTabBar counts={counts} />
    </div>
  );
}
