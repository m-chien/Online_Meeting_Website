import * as React from "react";
import { cn } from "@/lib/utils";

type AdminBadgeVariant = "sage" | "neutral" | "dark";

const variants: Record<AdminBadgeVariant, string> = {
  sage: "border-admin-sage bg-admin-sage text-admin-charcoal",
  neutral: "border-admin-border bg-admin-background text-admin-secondary-text",
  dark: "border-admin-dark-accent bg-admin-dark-accent text-admin-white",
};

export interface AdminBadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: AdminBadgeVariant;
}

export function AdminBadge({ className, variant = "neutral", ...props }: AdminBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-medium leading-none",
        variants[variant],
        className
      )}
      {...props}
    />
  );
}
