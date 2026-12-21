import { useState } from "react";
import { Check, ChevronRight, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useEnableNotifications } from "@/features/profile/use-notifications";
import { cn } from "@/lib/utils";
import { rememberAskedForNotifications } from "./first-run";
import { StepFooter } from "./step";

const WE_SEND = [
  "New sessions, as soon as a host posts one",
  "You got a spot off the waitlist",
  "Your top-up or withdrawal went through",
  "A match score waiting for you to confirm",
];

export function NotifyStep({ onNext }: { onNext: () => void }) {
  const { loading, enable } = useEnableNotifications();
  const [on, setOn] = useState(false);

  function leave() {
    rememberAskedForNotifications();
    onNext();
  }

  return (
    <>
      <div className="mt-7 rounded-2xl bg-brand-soft px-4 py-7" aria-hidden>
        <div className="flex gap-3 rounded-2xl bg-card px-3.5 py-3 shadow-[0_8px_24px_rgba(0,0,0,0.12)]">
          <img src="/icons/app-icon.svg" alt="" className="h-9 w-9 shrink-0 rounded-[9px]" />
          <div className="min-w-0 flex-1 text-sm">
            <p className="flex justify-between text-xs text-muted-foreground">
              <span>SS Badminton</span>
              <span>now</span>
            </p>
            <p className="mt-0.5 font-semibold">New session</p>
            <p className="leading-[19px]">
              Thu, 20 Nov, 8:00 pm at Lavana 2. RSVP now to grab a spot.
            </p>
          </div>
        </div>
      </div>

      <p className="mt-6 text-sm font-semibold">We only send:</p>
      <ul className="mt-2.5 space-y-2.5 text-[15px]">
        {WE_SEND.map((line) => (
          <li key={line} className="flex items-center gap-2.5">
            <Check
              className="h-[18px] w-[18px] shrink-0 text-brand-strong"
              strokeWidth={2.5}
              aria-hidden
            />
            {line}
          </li>
        ))}
      </ul>

      <StepFooter>
        <Button
          size="cta"
          variant={on ? "joined" : "brand"}
          className="h-13 disabled:pointer-events-none"
          aria-live="polite"
          // Stays readable once on: it's the confirmation, not a dead control
          aria-disabled={on}
          disabled={loading}
          onClick={async () => {
            if (!on && (await enable())) setOn(true);
          }}
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Bell ringing={on} />}
          {on ? "Notifications on" : "Turn on notifications"}
        </Button>
        <Button
          size="cta"
          variant="ghost"
          className={cn(!on && "font-medium text-muted-foreground")}
          onClick={leave}
        >
          {on ? "Continue" : "Not now"}
          {on && <ChevronRight className="-ml-1 h-4 w-4" aria-hidden />}
        </Button>
      </StepFooter>
    </>
  );
}

/** Swings once, only after the phone has said yes (see `.bell-ring` in globals.css). */
function Bell({ ringing }: { ringing: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("h-[18px] w-[18px]", ringing && "bell-ring")}
      aria-hidden
    >
      <path className="bell-body" d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
      <path className="bell-clapper" d="M10.3 21a1.9 1.9 0 0 0 3.4 0" />
    </svg>
  );
}
