import { CountBadge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

/** A row of filter pills. `todo` draws the count as a badge: it's waiting on you. */
export function FilterChips<T extends string>({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: string; count?: number; todo?: boolean }[];
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="-mx-4 flex gap-1.5 overflow-x-auto px-4 py-1.5 [scrollbar-width:none] lg:mx-0 lg:px-0"
    >
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            // 32px pill, 44px tap target
            "relative flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-[13px] font-medium transition-[color,background-color,border-color,scale] duration-150 after:absolute after:-inset-y-1.5 after:inset-x-0 after:content-[''] active:scale-[0.97]",
            value === o.value
              ? "border-transparent bg-brand-soft text-brand-strong"
              : "bg-card hover:bg-muted",
          )}
        >
          {o.label}
          {o.todo ? (
            <CountBadge count={o.count ?? 0} className="h-[18px] min-w-[18px]" />
          ) : (
            o.count !== undefined && <span className="tabular-nums">{o.count}</span>
          )}
        </button>
      ))}
    </div>
  );
}
