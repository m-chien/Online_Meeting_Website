import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center whitespace-nowrap rounded-lg text-sm font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#293B52] disabled:pointer-events-none disabled:opacity-50 select-none",
  {
    variants: {
      variant: {
        default:
          "bg-[#293B52] text-white shadow-xs hover:bg-[#1E2D3E] active:scale-[0.98]",
        destructive:
          "bg-[#D77F7F] text-white shadow-xs hover:bg-[#C86E6E] active:scale-[0.98]",
        outline:
          "border border-[#E5E9EE] bg-white text-[#263345] hover:bg-[#F5F6F4] hover:border-[#D3DFED]",
        secondary:
          "bg-[#EDF1F5] text-[#263345] hover:bg-[#E0E7EE]",
        ghost:
          "text-[#263345] hover:bg-[#EDF1F5] hover:text-[#1B2737]",
        accent:
          "bg-[#D4A477] text-white hover:bg-[#C59363] active:scale-[0.98]",
        link:
          "text-[#293B52] underline-offset-4 hover:underline",
        navySoft:
          "bg-[#E8EEF5] text-[#293B52] font-semibold hover:bg-[#D9E4F0]",
      },
      size: {
        default: "h-9 px-4 py-2",
        sm: "h-8 rounded-md px-3 text-xs",
        lg: "h-10 rounded-lg px-6 text-sm",
        icon: "h-9 w-9",
        iconSm: "h-8 w-8",
        iconLg: "h-11 w-11",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };

