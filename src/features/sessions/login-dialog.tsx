import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { LoginButtons } from "@/features/auth/login-buttons";

interface LoginDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function LoginDialog({ open, onOpenChange }: LoginDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <img src="/icons/app-icon.svg" alt="" className="mx-auto mb-2 h-14 w-14 rounded-2xl" />
          <DialogTitle className="text-center">Sign in to RSVP</DialogTitle>
        </DialogHeader>
        <LoginButtons />
      </DialogContent>
    </Dialog>
  );
}
