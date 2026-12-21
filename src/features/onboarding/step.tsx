import type { ReactNode } from "react";
import { ChevronLeft } from "lucide-react";
import { cn } from "@/lib/utils";

/** The frame around each numbered step: back, progress bar, Skip, then the heading. */
export function StepFrame({
  index,
  total,
  title,
  lead,
  onBack,
  onSkip,
  children,
}: {
  index: number;
  total: number;
  title: string;
  /** Left out when the step writes its own (it depends on a choice inside the step). */
  lead?: string;
  onBack: () => void;
  onSkip: () => void;
  children: ReactNode;
}) {
  return (
    <>
      <div className="flex h-11 items-center gap-4">
        <button
          type="button"
          aria-label="Back"
          onClick={onBack}
          className="-ml-3 flex h-11 w-11 items-center justify-center"
        >
          <ChevronLeft className="h-6 w-6" aria-hidden />
        </button>
        <div
          role="progressbar"
          aria-label={`Step ${index + 1} of ${total}`}
          aria-valuemin={1}
          aria-valuemax={total}
          aria-valuenow={index + 1}
          className="flex flex-1 gap-1.5"
        >
          {Array.from({ length: total }, (_, i) => (
            <span
              key={i}
              className={cn(
                "h-1 flex-1 rounded-full transition-colors",
                i <= index ? "bg-brand-strong" : "bg-border",
              )}
            />
          ))}
        </div>
        <button
          type="button"
          onClick={onSkip}
          className="-mr-2 h-11 px-2 text-sm font-medium text-muted-foreground"
        >
          Skip
        </button>
      </div>
      <p className="mt-7 text-[13px] text-muted-foreground">
        {index + 1} of {total}
      </p>
      <h1 className="mt-1 text-[28px] leading-[34px] font-bold text-balance">{title}</h1>
      {lead && <StepLead>{lead}</StepLead>}
      {children}
    </>
  );
}

export function StepLead({ children }: { children: ReactNode }) {
  return <p className="mt-2 text-[15px] leading-[22px] text-muted-foreground">{children}</p>;
}

/** The step's buttons, held at the bottom of the screen. */
export function StepFooter({ children }: { children: ReactNode }) {
  return <div className="mt-auto flex flex-col gap-2 pt-8">{children}</div>;
}
