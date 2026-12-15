import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition-colors",
  {
    variants: {
      variant: {
        default: "border-transparent bg-ink text-paper",
        secondary: "border-line bg-paper-deep text-ink-soft",
        destructive: "border-danger/25 bg-danger/12 text-danger",
        outline: "border-line bg-paper text-ink-soft",
        success: "border-accent/25 bg-accent-soft text-accent",
        warning: "border-[#B88A3E]/30 bg-[#F4EAD6] text-[#8B6422] dark:bg-[#B88A3E]/18 dark:text-[#D9B36C]",
        accent: "border-accent/25 bg-accent-soft text-accent",
        live: "border-coral/30 bg-coral-soft text-[#A34B42] dark:text-[#E59990]",
        sky: "border-accent/20 bg-paper-deep text-ink-soft",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
