import * as React from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export type AdminSelectProps = React.SelectHTMLAttributes<HTMLSelectElement>;

export const AdminSelect = React.forwardRef<HTMLSelectElement, AdminSelectProps>(
  ({ className, children, "aria-invalid": ariaInvalid, ...props }, ref) => (
    <span className="relative block w-full">
      <select
        ref={ref}
        aria-invalid={ariaInvalid}
        className={cn(
          "h-10 w-full cursor-pointer appearance-none rounded-admin-control border bg-admin-white py-2 pl-3 pr-9 text-sm text-admin-charcoal shadow-admin-control outline-none transition hover:border-admin-accent-hover focus-visible:border-admin-dark-accent focus-visible:ring-2 focus-visible:ring-admin-dark-accent/20 disabled:cursor-not-allowed disabled:bg-admin-background disabled:text-admin-secondary-text aria-[invalid=true]:border-admin-charcoal",
          ariaInvalid ? "border-admin-charcoal" : "border-admin-border",
          className
        )}
        {...props}
      >
        {children}
      </select>
      <ChevronDown
        aria-hidden="true"
        className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-admin-secondary-text"
      />
    </span>
  )
);
AdminSelect.displayName = "AdminSelect";
