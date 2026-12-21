import { Link } from "@tanstack/react-router";
import { MessageCircle, Pencil, Shield, User } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { AdjustBalanceDialog } from "@/features/members/adjust-balance-dialog";
import type { MemberRow } from "@/features/members/server";
import { ToggleHostButton } from "@/features/members/toggle-host-button";
import { whatsAppLink } from "@/lib/phone";
import { CLUB_TIME_ZONE, cn, formatCurrency, formatSigned } from "@/lib/utils";

const ROLES = { PLAYER: "Player", HOST: "Host", ADMIN: "Admin" };

export const balanceText = (balance: number) =>
  balance < 0 ? formatSigned(balance) : formatCurrency(balance);

/** A wa.me link with a friendly reminder already typed; the admin still presses send. */
function reminderLink(member: MemberRow): string | null {
  const link = member.phone && whatsAppLink(member.phone);
  if (!link) return null;
  const text =
    member.balance < 0
      ? `Hi ${member.name}, your badminton wallet is at ${formatSigned(member.balance)}. Could you top up when you're free? Thanks!`
      : `Hi ${member.name}, your badminton wallet has ${formatCurrency(member.balance)} left. Top up before the next game to keep your spot. Thanks!`;
  return `${link}?text=${encodeURIComponent(text)}`;
}

/** Phones: tap a member, get everything an admin can do about them. */
export function MemberSheet({
  member,
  onClose,
}: {
  member: MemberRow | null;
  onClose: () => void;
}) {
  return (
    <Dialog open={!!member} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="gap-0">{member && <Body member={member} />}</DialogContent>
    </Dialog>
  );
}

function Body({ member }: { member: MemberRow }) {
  const reminder = reminderLink(member);
  const row =
    "flex min-h-14 w-full items-center gap-3 text-left text-[15px] outline-none focus-visible:ring-2 focus-visible:ring-ring active:opacity-60";
  const icon = "h-[18px] w-[18px] shrink-0 text-muted-foreground";
  const joined = new Date(member.joinedAt).toLocaleDateString("en", {
    timeZone: CLUB_TIME_ZONE,
    month: "short",
    year: "numeric",
  });

  return (
    <>
      <div className="flex items-center gap-3 border-b pb-4">
        <Avatar className="h-11 w-11">
          <AvatarImage src={member.image || undefined} alt="" />
          <AvatarFallback className="bg-brand font-semibold text-brand-foreground">
            {member.name.charAt(0).toUpperCase()}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1 text-left">
          <DialogTitle className="truncate text-base">{member.name}</DialogTitle>
          <DialogDescription className="text-[13px]">
            {ROLES[member.role]} · joined {joined}
          </DialogDescription>
        </div>
        <p className={cn("font-semibold tabular-nums", member.balance < 0 && "text-danger")}>
          {balanceText(member.balance)}
        </p>
      </div>
      <div className="divide-y">
        {reminder ? (
          <a href={reminder} target="_blank" rel="noreferrer" className={row}>
            <MessageCircle className={icon} aria-hidden />
            Send balance reminder on WhatsApp
          </a>
        ) : (
          <p className={cn(row, "text-muted-foreground active:opacity-100")}>
            <MessageCircle className={icon} aria-hidden />
            No WhatsApp number to remind them on
          </p>
        )}
        <AdjustBalanceDialog
          userId={member.id}
          memberName={member.name}
          balance={member.balance}
          trigger={
            <button type="button" className={row}>
              <Pencil className={icon} aria-hidden />
              Adjust balance
            </button>
          }
        />
        {member.role !== "ADMIN" && (
          <ToggleHostButton
            userId={member.id}
            memberName={member.name}
            isHost={member.role === "HOST"}
            trigger={
              <button type="button" className={row}>
                <Shield className={icon} aria-hidden />
                {member.role === "HOST" ? "Remove host" : "Make host"}
              </button>
            }
          />
        )}
        <Link to="/admin/members/$id" params={{ id: member.id }} className={row}>
          <User className={icon} aria-hidden />
          View sessions and wallet history
        </Link>
      </div>
      <DialogClose asChild>
        <Button variant="outline" size="cta" className="mt-3">
          Close
        </Button>
      </DialogClose>
    </>
  );
}
