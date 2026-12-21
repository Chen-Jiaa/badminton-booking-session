import { createFileRoute, useNavigate, useRouter } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";
import { LoginButtons } from "@/features/auth/login-buttons";

export const Route = createFileRoute("/login")({
  component: LoginPage,
});

function LoginPage() {
  const router = useRouter();
  const navigate = useNavigate();

  // Go back if we came from inside the app; otherwise (direct link, PWA launch) fall back to sessions.
  const handleBack = () => {
    if (router.history.canGoBack()) {
      router.history.back();
    } else {
      navigate({ to: "/sessions", replace: true });
    }
  };

  return (
    <div className="relative mx-auto flex min-h-dvh max-w-md flex-col">
      <button
        type="button"
        onClick={handleBack}
        className="absolute left-2 top-[max(0.5rem,env(safe-area-inset-top))] z-10 inline-flex h-11 items-center gap-1 px-2 text-sm font-medium text-brand-strong"
      >
        <ChevronLeft className="h-4 w-4" />
        Back
      </button>
      <div
        aria-hidden
        className="relative flex h-[52dvh] max-h-[440px] shrink-0 items-center justify-center overflow-hidden rounded-b-[32px] bg-brand-soft"
      >
        <span className="absolute top-[60px] -left-10 h-16 w-40 rounded-full bg-brand" />
        <span className="absolute top-[120px] -right-[30px] h-[120px] w-[120px] rounded-full bg-brand-strong" />
        <span className="absolute bottom-[50px] left-10 h-14 w-[200px] rounded-full bg-brand" />
        <span className="absolute right-[60px] bottom-[90px] h-6 w-6 rounded-full bg-brand-strong" />
        <img
          src="/icons/app-icon.svg"
          alt=""
          className="relative h-28 w-28 rounded-[26px] shadow-[0_12px_32px_rgba(0,0,0,0.25)]"
        />
      </div>
      <div className="flex flex-1 flex-col px-6 pt-8 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
        <h1 className="text-3xl leading-9 font-bold">SS Badminton Club</h1>
        <p className="mt-2.5 leading-6 text-muted-foreground">
          Join games, pay from your wallet, and climb the monthly leaderboard.
        </p>
        <div className="mt-auto pt-8">
          <LoginButtons />
        </div>
      </div>
    </div>
  );
}
