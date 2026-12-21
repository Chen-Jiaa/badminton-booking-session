import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex select-none items-center justify-center whitespace-nowrap rounded-full text-sm font-semibold ring-offset-background transition-[color,background-color,border-color,scale] duration-150 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground hover:bg-primary/80 disabled:bg-muted disabled:text-muted-foreground",
        destructive:
          "bg-danger-fill text-destructive-foreground hover:bg-danger-fill/90 disabled:opacity-50",
        outline:
          "border border-border bg-card hover:bg-accent hover:text-accent-foreground disabled:opacity-50",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-secondary/80 disabled:opacity-50",
        // Primary call to action: Join / Sign in
        brand:
          "bg-brand text-brand-foreground hover:bg-brand-soft disabled:bg-muted disabled:text-muted-foreground",
        // Already joined
        joined: "bg-brand-strong text-on-brand-strong hover:bg-brand-strong/90",
        ghost: "hover:bg-accent hover:text-accent-foreground disabled:opacity-50",
        link: "text-brand-strong underline-offset-4 hover:underline",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "relative h-9 px-3.5 after:absolute after:-inset-1 after:content-['']",
        lg: "h-11 px-8",
        icon: "h-10 w-10",
        // Full-width pill used for the Join / Sign in / Joined actions
        cta: "h-11 w-full gap-2 px-4",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />
    );
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };
