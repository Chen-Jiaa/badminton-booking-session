import { Link, useMatchRoute } from "@tanstack/react-router";
import type { LucideIcon } from "lucide-react";
import { CountBadge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export type GlassBarItem = { href: string; icon: LucideIcon; label: string; count?: number };

/** The floating glass tab bar, shared by the player app and admin mode. */
export function GlassBar({
  items,
  label,
  className,
}: {
  items: GlassBarItem[];
  label: string;
  className?: string;
}) {
  const matchRoute = useMatchRoute();
  const activeIndex = items.findIndex((item) => !!matchRoute({ to: item.href, fuzzy: true }));

  return (
    <div
      className={cn("pointer-events-none fixed inset-x-0 z-40 px-4", className)}
      style={{ bottom: "var(--nav-gap)" }}
    >
      <nav
        aria-label={label}
        className="glass-bar pointer-events-auto relative mx-auto flex h-16 max-w-lg rounded-full p-1.5 sm:max-w-md"
      >
        <span
          aria-hidden
          className="glass-sheen pointer-events-none absolute inset-x-px top-px h-1/2 rounded-t-full"
        />
        {/* Sliding active indicator */}
        <span
          aria-hidden
          className="glass-pill pointer-events-none absolute inset-y-1.5 left-1.5 rounded-full transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]"
          style={{
            width: `calc((100% - 0.75rem) / ${items.length})`,
            transform: `translateX(${Math.max(activeIndex, 0) * 100}%)`,
            opacity: activeIndex < 0 ? 0 : 1,
          }}
        />
        {items.map((item, i) => {
          const isActive = i === activeIndex;
          return (
            <Link
              key={item.href}
              to={item.href}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "relative flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-full text-[11px] leading-none outline-none transition-[color,scale] duration-150 focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.96]",
                isActive
                  ? "font-semibold text-(--nav-active-ink)"
                  : "font-medium text-muted-foreground",
              )}
            >
              {/* The count anchors to the icon, not the full-width cell */}
              <span className="relative">
                <item.icon className="h-5 w-5" aria-hidden />
                <CountBadge count={item.count ?? 0} className="absolute -right-3 -top-2" />
              </span>
              {item.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
