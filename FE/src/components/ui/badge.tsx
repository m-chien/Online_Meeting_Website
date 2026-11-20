import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-sm px-2 py-0.5 font-mono text-[11px] uppercase tracking-wider font-medium border transition-colors focus:outline-2 focus:outline-offset-2 focus:outline-accent",
  {
    variants: {
      variant: {
        default:
          "border-ink bg-ink text-paper",
        secondary:
          "border-line bg-paper-deep text-ink-soft",
        outline:
          "border-line text-ink bg-transparent",
        success:
          "border-moss/40 bg-moss/10 text-moss",
        danger:
          "border-danger/40 bg-danger/10 text-danger",
        warning:
          "border-accent/40 bg-accent/10 text-accent",
        accent:
          "border-accent/40 bg-accent/10 text-accent",
        live:
          "border-accent bg-accent text-accent-ink",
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
