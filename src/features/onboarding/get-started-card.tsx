import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Check, ChevronRight, X } from "lucide-react";
import { cn, formatCurrency } from "@/lib/utils";

const DISMISSED_KEY = "get-started-dismissed-at";
const COMES_BACK_AFTER_MS = 7 * 24 * 60 * 60 * 1000;

/** The first three things a member needs. Closing it hides it for 7 days; gone for good once all are done. */
export function GetStartedCard({
  hasPhone,
  hasMoney,
  hasJoined,
  nextSession,
}: {
  hasPhone: boolean;
  hasMoney: boolean;
  hasJoined: boolean;
  nextSession: { id: string; minBalance: string } | undefined;
}) {
  // Start hidden so the server render and first client render agree (localStorage is client-only)
  const [dismissed, setDismissed] = useState(true);
  useEffect(() => {
    const closedAt = Number(localStorage.getItem(DISMISSED_KEY));
    setDismissed(Date.now() - closedAt < COMES_BACK_AFTER_MS);
  }, []);

  const deposit = parseFloat(nextSession?.minBalance ?? "0");
  const tasks = [
    { label: "Add your WhatsApp number", done: hasPhone, link: { to: "/profile" } as const },
    {
      label: "Top up your wallet",
      hint: deposit > 0 ? `${formatCurrency(deposit)} deposit to join a game` : undefined,
      done: hasMoney,
      link: { to: "/wallet" } as const,
    },
    {
      label: "Join your first game",
      done: hasJoined,
      link: nextSession
        ? ({ to: "/sessions/$id", params: { id: nextSession.id } } as const)
        : undefined,
    },
  ];
  const doneCount = tasks.filter((t) => t.done).length;
  if (dismissed || doneCount === tasks.length) return null;

  return (
    <section
      aria-labelledby="get-started"
      className="rise-in relative rounded-2xl border bg-card p-4 pb-1 shadow-sm"
    >
      <h2 id="get-started" className="font-semibold tracking-tight">
        Get started
      </h2>
      <p className="text-[13px] text-muted-foreground">
        {doneCount} of {tasks.length} done
      </p>
      <button
        type="button"
        aria-label="Dismiss"
        className="absolute top-1.5 right-1.5 flex h-11 w-11 items-center justify-center text-muted-foreground"
        onClick={() => {
          localStorage.setItem(DISMISSED_KEY, String(Date.now()));
          setDismissed(true);
        }}
      >
        <X className="h-4 w-4" aria-hidden />
      </button>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden>
        <div
          className="h-full rounded-full bg-brand-strong"
          style={{ width: `${(doneCount / tasks.length) * 100}%` }}
        />
      </div>
      <ul className="mt-1 divide-y">
        {tasks.map((task) => {
          const row = (
            <>
              <span
                className={cn(
                  "flex h-6 w-6 shrink-0 items-center justify-center rounded-full",
                  task.done
                    ? "bg-brand-strong text-on-brand-strong"
                    : "border-2 border-border-strong",
                )}
              >
                {task.done && <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden />}
              </span>
              <span className="flex-1 text-sm">
                <span
                  className={task.done ? "text-muted-foreground line-through" : "font-semibold"}
                >
                  {task.label}
                </span>
                {task.done && <span className="sr-only">, done</span>}
                {!task.done && task.hint && (
                  <span className="block text-xs text-muted-foreground">{task.hint}</span>
                )}
              </span>
            </>
          );
          return (
            <li key={task.label}>
              {task.done || !task.link ? (
                <div className="flex min-h-13 items-center gap-3 py-2">{row}</div>
              ) : (
                <Link
                  {...task.link}
                  className="flex min-h-13 items-center gap-3 py-2 transition-[scale] active:scale-[0.98] motion-reduce:active:scale-100"
                >
                  {row}
                  <ChevronRight className="h-4 w-4 text-muted-foreground" aria-hidden />
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
