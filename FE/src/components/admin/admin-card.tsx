import * as React from "react";
import { cn } from "@/lib/utils";

export const AdminCard = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(
        "rounded-admin-card border border-admin-border bg-admin-white shadow-admin-card",
        className
      )}
      {...props}
    />
  )
);
AdminCard.displayName = "AdminCard";

export const AdminCardHeader = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn("space-y-1.5 p-5 sm:p-6", className)} {...props} />
  )
);
AdminCardHeader.displayName = "AdminCardHeader";

export const AdminCardTitle = React.forwardRef<HTMLHeadingElement, React.HTMLAttributes<HTMLHeadingElement>>(
  ({ className, ...props }, ref) => (
    <h2 ref={ref} className={cn("text-base font-semibold tracking-tight text-admin-charcoal", className)} {...props} />
  )
);
AdminCardTitle.displayName = "AdminCardTitle";

export const AdminCardDescription = React.forwardRef<HTMLParagraphElement, React.HTMLAttributes<HTMLParagraphElement>>(
  ({ className, ...props }, ref) => (
    <p ref={ref} className={cn("text-sm leading-5 text-admin-secondary-text", className)} {...props} />
  )
);
AdminCardDescription.displayName = "AdminCardDescription";

export const AdminCardContent = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn("px-5 pb-5 sm:px-6 sm:pb-6", className)} {...props} />
  )
);
AdminCardContent.displayName = "AdminCardContent";
