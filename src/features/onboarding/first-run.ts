// Who sees the first-sign-in screens (`/welcome`). New accounts always do. On iPhone the
// installed app has its own storage and sign-in, and is the only place alerts can be
// turned on, so the first sign-in there goes straight to the notifications step.
import { isInstalled } from "@/lib/install";
import { pushSupported } from "@/lib/push-client";

export type WelcomeStep = "about" | "install" | "notify" | "done";

const ASKED_KEY = "asked-for-notifications";

/** Where `/welcome` starts. `only`: show just that step, then go to Sessions (returning members). */
export type WelcomeSearch = { step: WelcomeStep; only?: true };

export function firstStepAfterSignIn(isNewUser: boolean): WelcomeSearch | null {
  if (isNewUser) return { step: "about" };
  const askHere =
    isInstalled() &&
    pushSupported() &&
    Notification.permission === "default" &&
    !localStorage.getItem(ASKED_KEY);
  return askHere ? { step: "notify", only: true } : null;
}

export function rememberAskedForNotifications() {
  localStorage.setItem(ASKED_KEY, "1");
}

/** The numbered steps that make sense on this phone, in order. */
export function welcomeSteps(): WelcomeStep[] {
  return [
    "about",
    ...(isInstalled() ? [] : (["install"] as const)),
    ...(pushSupported() ? (["notify"] as const) : []),
  ];
}
