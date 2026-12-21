import { useState, type ReactNode } from "react";
import { Share, SquarePlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { isAndroid, useInstallPrompt } from "@/lib/install";
import { StepFooter, StepLead } from "./step";

const APP_ICON = <img src="/icons/app-icon.svg" alt="" className="h-7 w-7 rounded-lg" />;

export function InstallStep({ onNext }: { onNext: () => void }) {
  const [phone, setPhone] = useState<"iphone" | "android">(() =>
    isAndroid() ? "android" : "iphone",
  );
  const install = useInstallPrompt();
  const oneTap = phone === "android" && install;

  return (
    <>
      <StepLead>
        {phone === "iphone"
          ? "It opens like an app, and on iPhone it's the only way to get game alerts."
          : "It opens like an app, full screen, straight from your home screen."}
      </StepLead>
      <Tabs
        value={phone}
        onValueChange={(v) => setPhone(v as "iphone" | "android")}
        className="mt-6"
      >
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="iphone">iPhone</TabsTrigger>
          <TabsTrigger value="android">Android</TabsTrigger>
        </TabsList>
      </Tabs>

      <ol className="mt-5 space-y-2.5">
        {phone === "iphone" ? (
          <>
            <Instruction n={1} icon={<Share className="h-5 w-5 text-brand-strong" aria-hidden />}>
              Tap <b>Share</b> in Safari&rsquo;s toolbar
            </Instruction>
            <Instruction n={2} icon={<SquarePlus className="h-5 w-5" aria-hidden />}>
              Scroll down and tap <b>Add to Home Screen</b>
            </Instruction>
          </>
        ) : install ? (
          <>
            <Instruction n={1}>
              Tap <b>Add to Home Screen</b> below
            </Instruction>
            <Instruction n={2}>
              Tap <b>Install</b> when Chrome asks
            </Instruction>
          </>
        ) : (
          <>
            <Instruction n={1}>
              In Chrome, tap <b>⋮</b> at the top right
            </Instruction>
            <Instruction n={2} icon={<SquarePlus className="h-5 w-5" aria-hidden />}>
              Tap <b>Add to Home screen</b>
            </Instruction>
          </>
        )}
        <Instruction n={3} icon={APP_ICON}>
          Open <b>SS Badminton</b> from your Home Screen
        </Instruction>
      </ol>
      {oneTap && (
        <p className="mt-4 text-[13px] text-muted-foreground">
          No pop-up? In Chrome, tap <b className="text-foreground">⋮</b> at the top right, then{" "}
          <b className="text-foreground">Add to Home screen</b>.
        </p>
      )}

      <StepFooter>
        <Button
          size="cta"
          className="h-13"
          onClick={async () => {
            if (oneTap && !(await oneTap())) return;
            onNext();
          }}
        >
          {oneTap ? "Add to Home Screen" : "I've added it"}
        </Button>
        <Button
          size="cta"
          variant="ghost"
          className="font-medium text-muted-foreground"
          onClick={onNext}
        >
          Not now
        </Button>
      </StepFooter>
    </>
  );
}

function Instruction({ n, icon, children }: { n: number; icon?: ReactNode; children: ReactNode }) {
  return (
    <li className="flex min-h-14 items-center gap-3.5 rounded-2xl border bg-card px-4 py-3 text-[15px] leading-snug">
      <span
        aria-hidden
        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand text-[13px] font-semibold text-brand-foreground"
      >
        {n}
      </span>
      <span className="flex-1">{children}</span>
      {icon}
    </li>
  );
}
