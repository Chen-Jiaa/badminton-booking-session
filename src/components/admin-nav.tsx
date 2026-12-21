import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeftRight,
  Calendar,
  Download,
  ListChecks,
  MapPin,
  Sheet,
  Shield,
  Users,
  Wallet,
} from "lucide-react";
import { GlassBar, type GlassBarItem } from "@/components/glass-bar";
import { CountBadge } from "@/components/ui/badge";
import { sheetUrlQueryOptions } from "@/features/admin/server";
import { lastPlayerTab } from "@/lib/last-player-tab";
import { cn } from "@/lib/utils";

/** How many things are waiting behind each admin tab. */
export type AdminCounts = { total: number; sessions: number; money: number; members: number };

const tabs = (counts: AdminCounts) => [
  { href: "/admin/today", icon: ListChecks, label: "Today", count: counts.total },
  { href: "/admin/sessions", icon: Calendar, label: "Sessions", count: counts.sessions },
  { href: "/admin/money", icon: Wallet, label: "Money", count: counts.money },
  { href: "/admin/members", icon: Users, label: "Members", count: counts.members },
];

/** Phones: the same glass bar as the player app. Only Today carries a count, so it reads as one total. */
export function AdminTabBar({ counts }: { counts: AdminCounts }) {
  const items: GlassBarItem[] = tabs(counts).map((t) =>
    t.href === "/admin/today" ? t : { ...t, count: 0 },
  );
  return <GlassBar label="Admin" items={items} className="lg:hidden" />;
}

/** Desktop: everything in a left sidebar, club tools included. */
export function AdminSidebar({ counts }: { counts: AdminCounts }) {
  const { data: sheetUrl } = useQuery(sheetUrlQueryOptions());
  const row =
    "flex items-center gap-2.5 rounded-lg px-2.5 text-sm transition-colors hover:bg-muted outline-none focus-visible:ring-2 focus-visible:ring-ring";
  return (
    <aside className="sticky top-0 hidden h-dvh w-[220px] shrink-0 flex-col gap-1 overflow-y-auto border-r bg-card px-3.5 py-5 lg:flex">
      <div className="flex items-center gap-2.5 px-2 pb-4">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-border-chrome bg-black text-white">
          <Shield className="h-4 w-4" aria-hidden />
        </span>
        <div className="leading-tight">
          <p className="text-sm font-bold">Admin</p>
          <p className="text-xs text-muted-foreground">SS Badminton Club</p>
        </div>
      </div>
      <nav aria-label="Admin" className="flex flex-col gap-1">
        {tabs(counts).map((tab, i) => (
          <Link
            key={tab.href}
            to={tab.href}
            activeOptions={{ exact: false, includeSearch: false }}
            className={cn(row, "h-10")}
            activeProps={{ className: "bg-brand-soft font-semibold text-brand-strong" }}
            inactiveProps={{ className: "font-medium" }}
          >
            <tab.icon className="h-[18px] w-[18px]" aria-hidden />
            <span className="flex-1">{tab.label}</span>
            {i === 0 ? (
              <CountBadge count={tab.count} className="h-5 min-w-5 px-1.5" />
            ) : (
              tab.count > 0 && (
                <span className="text-xs text-muted-foreground tabular-nums">{tab.count}</span>
              )
            )}
          </Link>
        ))}
      </nav>
      <p className="mx-2.5 mt-4 mb-1.5 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
        Club
      </p>
      <Link to="/admin/courts" className={cn(row, "h-9")}>
        Courts and venues
      </Link>
      <a href="/api/admin/export?dataset=ledger" download className={cn(row, "h-9")}>
        Export ledger (CSV)
      </a>
      {sheetUrl && (
        <a href={sheetUrl} target="_blank" rel="noreferrer" className={cn(row, "h-9")}>
          Google Sheet log
        </a>
      )}
      <SwitchToPlaying className="mt-auto h-10 bg-card hover:bg-muted" />
    </aside>
  );
}

/** Back to the player tab you were last on. */
export function SwitchToPlaying({ className }: { className?: string }) {
  const navigate = useNavigate();
  return (
    <button
      type="button"
      onClick={() => navigate({ to: lastPlayerTab() })}
      className={cn(
        "flex shrink-0 items-center gap-1.5 rounded-full border px-3 text-[13px] font-medium transition-[background-color,scale] duration-150 active:scale-[0.97]",
        className,
      )}
    >
      <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden />
      Switch to playing
    </button>
  );
}

/** Phones: the club links that live in the desktop sidebar. */
export function ClubTools() {
  const { data: sheetUrl } = useQuery(sheetUrlQueryOptions());
  const row = "flex min-h-13 items-center gap-3 px-4 text-[15px] active:bg-muted";
  const icon = "h-[18px] w-[18px] text-muted-foreground";
  return (
    <section className="lg:hidden">
      <h2 className="mb-2.5 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
        Club tools
      </h2>
      <div className="divide-y overflow-hidden rounded-2xl border bg-card">
        <Link to="/admin/courts" className={row}>
          <MapPin className={icon} aria-hidden />
          Courts and venues
        </Link>
        <a href="/api/admin/export?dataset=ledger" download className={row}>
          <Download className={icon} aria-hidden />
          Export ledger (CSV)
        </a>
        {sheetUrl && (
          <a href={sheetUrl} target="_blank" rel="noreferrer" className={row}>
            <Sheet className={icon} aria-hidden />
            Google Sheet log
          </a>
        )}
      </div>
    </section>
  );
}
