import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
  {
    variants: {
      variant: {
        default:
          "border-transparent bg-[#293B52] text-white",
        secondary:
          "border-transparent bg-[#EDF1F5] text-[#263345]",
        outline:
          "border border-[#E5E9EE] text-[#263345] bg-white",
        success:
          "border-transparent bg-[#EBF2EE] text-[#4A725D] font-semibold",
        danger:
          "border-transparent bg-[#FAEEEE] text-[#B85757] font-semibold",
        warning:
          "border-transparent bg-[#FAF5EA] text-[#9A7228] font-semibold",
        accent:
          "border-transparent bg-[#F8F2EB] text-[#A67544] font-semibold",
        live:
          "border-transparent bg-[#FAEEEE] text-[#D77F7F] font-semibold animate-pulse",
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

