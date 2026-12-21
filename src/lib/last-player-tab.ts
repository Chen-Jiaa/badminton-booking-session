// "Switch to playing" in admin mode goes back to the player tab you came from.
const KEY = "last-player-tab";
const TABS = ["/sessions", "/leaderboard", "/wallet"] as const;
export type PlayerTab = (typeof TABS)[number];

export function rememberPlayerTab(pathname: string) {
  const tab = TABS.find((t) => pathname.startsWith(t));
  if (tab) sessionStorage.setItem(KEY, tab);
}

export function lastPlayerTab(): PlayerTab {
  return TABS.find((t) => t === sessionStorage.getItem(KEY)) ?? "/sessions";
}
