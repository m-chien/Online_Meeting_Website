import * as React from "react";
import { cn } from "@/lib/utils";

export type AdminInputProps = React.InputHTMLAttributes<HTMLInputElement>;

export const AdminInput = React.forwardRef<HTMLInputElement, AdminInputProps>(
  ({ className, "aria-invalid": ariaInvalid, ...props }, ref) => (
    <input
      ref={ref}
      aria-invalid={ariaInvalid}
      className={cn(
        "h-10 w-full rounded-admin-control border bg-admin-white px-3 text-sm text-admin-charcoal shadow-admin-control outline-none transition placeholder:text-admin-secondary-text hover:border-admin-accent-hover focus-visible:border-admin-dark-accent focus-visible:ring-2 focus-visible:ring-admin-dark-accent/20 disabled:cursor-not-allowed disabled:bg-admin-background disabled:text-admin-secondary-text aria-[invalid=true]:border-admin-charcoal aria-[invalid=true]:focus-visible:ring-admin-charcoal/15",
        ariaInvalid ? "border-admin-charcoal" : "border-admin-border",
        className
      )}
      {...props}
    />
  )
);
AdminInput.displayName = "AdminInput";
