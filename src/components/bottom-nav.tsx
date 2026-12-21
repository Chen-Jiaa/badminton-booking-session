import { Calendar, Shield, Trophy, Wallet } from "lucide-react";
import { GlassBar } from "@/components/glass-bar";

interface BottomNavProps {
  isAdmin?: boolean;
  /** Everything waiting in admin mode. */
  adminTodoCount?: number;
  /** Matches waiting on this player to accept or confirm. */
  pendingMatchesCount?: number;
}

export function BottomNav({
  isAdmin = false,
  adminTodoCount = 0,
  pendingMatchesCount = 0,
}: BottomNavProps) {
  return (
    <GlassBar
      label="Main"
      items={[
        { href: "/sessions", icon: Calendar, label: "Sessions", count: pendingMatchesCount },
        { href: "/leaderboard", icon: Trophy, label: "Leaderboard" },
        { href: "/wallet", icon: Wallet, label: "Wallet" },
        ...(isAdmin
          ? [{ href: "/admin/today", icon: Shield, label: "Admin", count: adminTodoCount }]
          : []),
      ]}
    />
  );
}
