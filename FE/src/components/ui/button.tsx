import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center whitespace-nowrap rounded-sm text-sm font-medium transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:pointer-events-none disabled:opacity-50 select-none cursor-pointer",
  {
    variants: {
      variant: {
        default:
          "bg-accent text-accent-ink border border-ink shadow-hard-sm hard-press-sm hover:bg-accent/95",
        destructive:
          "bg-danger text-accent-ink border border-ink shadow-hard-sm hard-press-sm hover:bg-danger/95",
        outline:
          "border border-ink bg-paper text-ink shadow-hard-sm hard-press-sm hover:bg-paper-deep",
        secondary:
          "bg-paper-deep text-ink border border-line hover:border-ink",
        ghost:
          "text-ink-soft hover:bg-paper-deep/70 hover:text-ink",
        accent:
          "bg-accent text-accent-ink border border-ink shadow-hard-sm hard-press-sm hover:bg-accent/95",
        link:
          "text-accent underline underline-offset-4 hover:text-ink",
        navySoft:
          "bg-paper-deep text-ink border border-line hover:border-ink",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-8 rounded-sm px-3 text-xs",
        lg: "h-11 rounded-sm px-6 text-sm",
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
