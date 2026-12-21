// Putting the app on the phone's home screen. Chrome hands out its install prompt once,
// early, as a `beforeinstallprompt` event, so it's caught here (from `src/client.tsx`)
// and kept until a screen wants to offer it.
import { useSyncExternalStore } from "react";

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

let saved: BeforeInstallPromptEvent | null = null;
const listeners = new Set<() => void>();
function setSaved(next: BeforeInstallPromptEvent | null) {
  saved = next;
  listeners.forEach((l) => l());
}

export function captureInstallPrompt() {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault(); // stop Chrome's mini-infobar; we show our own button
    setSaved(e as BeforeInstallPromptEvent);
  });
  window.addEventListener("appinstalled", () => setSaved(null));
}

/** Chrome's one-tap install, or null where the browser can't (iPhone, or already used). */
export function useInstallPrompt(): (() => Promise<boolean>) | null {
  const event = useSyncExternalStore(
    (onChange) => {
      listeners.add(onChange);
      return () => listeners.delete(onChange);
    },
    () => saved,
    () => null,
  );
  if (!event) return null;
  return async () => {
    await event.prompt();
    const { outcome } = await event.userChoice;
    setSaved(null); // the event can only be used once
    return outcome === "accepted";
  };
}

/** Already running from the home screen. */
export function isInstalled(): boolean {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    // Older iOS Safari only exposes this flag
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

export function isAndroid(): boolean {
  return /Android/i.test(navigator.userAgent);
}
