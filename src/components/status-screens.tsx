import { Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { SearchX, TriangleAlert, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";

function StatusScreen({
  icon: Icon,
  title,
  text,
  children,
}: {
  icon: LucideIcon;
  title: string;
  text: string;
  children: ReactNode;
}) {
  return (
    <main className="mx-auto flex min-h-[70dvh] max-w-sm flex-col items-center justify-center px-6 text-center">
      <span className="flex h-16 w-16 items-center justify-center rounded-full bg-brand-soft text-brand-strong">
        <Icon className="h-7 w-7" aria-hidden />
      </span>
      <h1 className="mt-5 text-2xl font-bold">{title}</h1>
      <p className="mt-2 text-balance text-muted-foreground">{text}</p>
      <div className="mt-7 flex w-full flex-col gap-2">{children}</div>
    </main>
  );
}

export function NotFoundScreen() {
  return (
    <StatusScreen
      icon={SearchX}
      title="Page not found"
      text="This link may be old, or the session was deleted by its host."
    >
      <Button asChild size="cta">
        <Link to="/sessions">Go to Sessions</Link>
      </Button>
    </StatusScreen>
  );
}

/** Any page that fails to load lands here, with the app's own way back. */
export function ErrorScreen({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  const offline = typeof navigator !== "undefined" && !navigator.onLine;
  const network =
    offline || /fetch|network|load failed/i.test(error instanceof Error ? error.message : "");
  return (
    <StatusScreen
      icon={TriangleAlert}
      title="Something went wrong"
      text="We couldn't load this page. Your wallet and bookings are safe."
    >
      <Button
        size="cta"
        onClick={() => {
          reset();
          router.invalidate();
        }}
      >
        Try again
      </Button>
      <Button asChild size="cta" variant="outline">
        <Link to="/sessions">Go to Sessions</Link>
      </Button>
      <p className="mt-3 text-xs text-muted-foreground">
        Error code: <span className="font-mono">{network ? "NETWORK_ERROR" : "PAGE_ERROR"}</span>
      </p>
    </StatusScreen>
  );
}
