import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** The club runs on Malaysia time; pass this to every date format so server-rendered
 * HTML (Vercel runs in UTC) matches what the browser renders. */
export const CLUB_TIME_ZONE = "Asia/Kuala_Lumpur";

export function formatCurrency(amount: number | string, currency = "RM"): string {
  const num = typeof amount === "string" ? parseFloat(amount) : amount;
  return `${currency} ${num.toFixed(2)}`;
}

export function formatDate(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleDateString("en-MY", {
    timeZone: CLUB_TIME_ZONE,
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatDateTime(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleString("en-MY", {
    timeZone: CLUB_TIME_ZONE,
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** "8:00 PM" */
export function formatClock(date: Date): string {
  return date
    .toLocaleTimeString("en", {
      timeZone: CLUB_TIME_ZONE,
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    })
    .replace(/\s/g, " "); // some browsers put a narrow no-break space before AM/PM
}

/** "Thu 20 Nov" */
export function formatDay(date: Date): string {
  const part = (options: Intl.DateTimeFormatOptions) =>
    date.toLocaleDateString("en", { timeZone: CLUB_TIME_ZONE, ...options });
  return `${part({ weekday: "short" })} ${part({ day: "numeric" })} ${part({ month: "short" })}`;
}

export function isClubToday(date: Date, now = new Date()): boolean {
  const key = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: CLUB_TIME_ZONE });
  return key(date) === key(now);
}

/** Money with its sign spelled out: "+RM 50.00", "−RM 8.20", "RM 0.00". */
export function formatSigned(amount: number | string): string {
  const num = typeof amount === "string" ? parseFloat(amount) : amount;
  const sign = num > 0 ? "+" : num < 0 ? "−" : "";
  return `${sign}${formatCurrency(Math.abs(num))}`;
}

/** "today, 2:14 PM", "yesterday, 9:40 PM", else "Thu 20 Nov, 8:00 PM" */
export function formatWhen(date: Date, now = new Date()): string {
  const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const day = isClubToday(date, now)
    ? "today"
    : isClubToday(date, yesterday)
      ? "yesterday"
      : formatDay(date);
  return `${day}, ${formatClock(date)}`;
}
