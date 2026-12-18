import * as React from "react";
import { cn } from "@/lib/utils";

type AdminButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "destructive";
type AdminButtonSize = "sm" | "default" | "lg" | "icon";

export interface AdminButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: AdminButtonVariant;
  size?: AdminButtonSize;
}

const variants: Record<AdminButtonVariant, string> = {
  primary: "bg-admin-dark-accent text-admin-white hover:bg-admin-accent-hover hover:text-admin-charcoal",
  secondary: "bg-admin-sage text-admin-charcoal hover:bg-admin-accent-hover",
  outline: "border border-admin-border bg-admin-white text-admin-charcoal hover:border-admin-accent-hover hover:bg-admin-background",
  ghost: "text-admin-secondary-text hover:bg-admin-sage hover:text-admin-charcoal",
  destructive: "border border-red-200 bg-admin-white text-red-700 hover:border-red-300 hover:bg-red-100 hover:text-red-800",
};

const sizes: Record<AdminButtonSize, string> = {
  sm: "min-h-8 px-3 text-xs",
  default: "min-h-10 px-4 text-sm",
  lg: "min-h-11 px-5 text-sm",
  icon: "h-10 w-10 p-0",
};

export const AdminButton = React.forwardRef<HTMLButtonElement, AdminButtonProps>(
  ({ className, variant = "primary", size = "default", type = "button", ...props }, ref) => (
    <button
      ref={ref}
      type={type}
      className={cn(
        "inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-admin-control font-medium transition-colors active:translate-y-px focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-admin-dark-accent disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50",
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    />
  )
);
AdminButton.displayName = "AdminButton";
