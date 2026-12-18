import * as React from "react";
import { cn } from "@/lib/utils";

export function AdminTableContainer({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("w-full overflow-x-auto rounded-admin-card border border-admin-border bg-admin-white", className)} {...props} />;
}

export const AdminTable = React.forwardRef<HTMLTableElement, React.TableHTMLAttributes<HTMLTableElement>>(
  ({ className, ...props }, ref) => (
    <table ref={ref} className={cn("w-full border-collapse text-left text-sm", className)} {...props} />
  )
);
AdminTable.displayName = "AdminTable";

export const AdminTableHead = React.forwardRef<HTMLTableSectionElement, React.HTMLAttributes<HTMLTableSectionElement>>(
  ({ className, ...props }, ref) => (
    <thead ref={ref} className={cn("bg-admin-background text-xs font-medium uppercase tracking-wide text-admin-secondary-text", className)} {...props} />
  )
);
AdminTableHead.displayName = "AdminTableHead";

export const AdminTableBody = React.forwardRef<HTMLTableSectionElement, React.HTMLAttributes<HTMLTableSectionElement>>(
  ({ className, ...props }, ref) => <tbody ref={ref} className={cn("divide-y divide-admin-border", className)} {...props} />
);
AdminTableBody.displayName = "AdminTableBody";

export const AdminTableRow = React.forwardRef<HTMLTableRowElement, React.HTMLAttributes<HTMLTableRowElement>>(
  ({ className, ...props }, ref) => (
    <tr ref={ref} className={cn("transition-colors hover:bg-admin-background", className)} {...props} />
  )
);
AdminTableRow.displayName = "AdminTableRow";

export const AdminTableHeader = React.forwardRef<HTMLTableCellElement, React.ThHTMLAttributes<HTMLTableCellElement>>(
  ({ className, ...props }, ref) => (
    <th ref={ref} className={cn("whitespace-nowrap px-4 py-3 font-medium first:pl-5 last:pr-5", className)} {...props} />
  )
);
AdminTableHeader.displayName = "AdminTableHeader";

export const AdminTableCell = React.forwardRef<HTMLTableCellElement, React.TdHTMLAttributes<HTMLTableCellElement>>(
  ({ className, ...props }, ref) => (
    <td ref={ref} className={cn("px-4 py-3.5 align-middle text-admin-charcoal first:pl-5 last:pr-5", className)} {...props} />
  )
);
AdminTableCell.displayName = "AdminTableCell";
