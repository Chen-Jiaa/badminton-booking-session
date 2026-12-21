import { useEffect, useState } from "react";
import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { currentUserQueryOptions } from "@/features/auth/server";
import { AboutStep } from "@/features/onboarding/about-step";
import { DoneStep } from "@/features/onboarding/done-step";
import {
  rememberAskedForNotifications,
  welcomeSteps,
  type WelcomeSearch,
  type WelcomeStep,
} from "@/features/onboarding/first-run";
import { InstallStep } from "@/features/onboarding/install-step";
import { NotifyStep } from "@/features/onboarding/notify-step";
import { StepFrame } from "@/features/onboarding/step";
import { profileQueryOptions } from "@/features/profile/server";
import { sessionsQueryOptions } from "@/features/sessions/server";

const STEPS = ["about", "install", "notify", "done"] as const;

const HEADINGS = {
  about: ["About you", "This is how you'll show up on game rosters."],
  install: ["Add it to your Home Screen"],
  notify: [
    "Hear about new sessions first",
    "Sessions fill up fast. We'll tell you the moment a host posts one.",
  ],
} satisfies Record<Exclude<WelcomeStep, "done">, [title: string, lead?: string]>;

/** First sign-in: about you, home screen, notifications, then the next games. All skippable. */
export const Route = createFileRoute("/welcome")({
  validateSearch: (search: Record<string, unknown>): Partial<WelcomeSearch> => {
    const step = STEPS.find((s) => s === search.step);
    if (!step) return {};
    return search.only === true && step !== "done" ? { step, only: true } : { step };
  },
  beforeLoad: async ({ context: { queryClient } }) => {
    const user = await queryClient.ensureQueryData(currentUserQueryOptions());
    if (!user) throw redirect({ to: "/login" });
  },
  loader: ({ context: { queryClient } }) =>
    Promise.all([
      queryClient.ensureQueryData(profileQueryOptions()),
      queryClient.ensureQueryData(sessionsQueryOptions()),
    ]),
  component: WelcomePage,
});

function WelcomePage() {
  // `only`: a returning member sent to one step (alerts in the installed app) sees just that
  const { step = "about", only } = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  // Which steps apply depends on the phone, so it's only known in the browser
  const [steps, setSteps] = useState<WelcomeStep[] | null>(null);
  useEffect(() => setSteps(only ? [step] : welcomeSteps()), [only, step]);

  const index = steps?.indexOf(step) ?? -1;
  const go = (to: WelcomeStep) => navigate({ search: { step: to } });
  const next = () =>
    only ? navigate({ to: "/sessions", replace: true }) : go(steps?.[index + 1] ?? "done");
  const back = () =>
    steps && index > 0 ? go(steps[index - 1]) : navigate({ to: "/sessions", replace: true });

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col px-6 pt-[calc(0.75rem+env(safe-area-inset-top))] pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
      {step === "done" ? (
        <DoneStep />
      ) : steps ? (
        <StepFrame
          key={step}
          index={Math.max(index, 0)}
          total={steps.length}
          title={HEADINGS[step][0]}
          lead={HEADINGS[step][1]}
          onBack={back}
          onSkip={() => {
            if (step === "notify") rememberAskedForNotifications();
            next();
          }}
        >
          {step === "about" && <AboutStep onNext={next} />}
          {step === "install" && <InstallStep onNext={next} />}
          {step === "notify" && <NotifyStep onNext={next} />}
        </StepFrame>
      ) : null}
    </main>
  );
}
