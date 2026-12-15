"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

interface MagneticButtonProps {
  children: React.ReactNode;
  className?: string;
}

export function MagneticButton({ children, className }: MagneticButtonProps) {
  return <div className={cn("inline-flex", className)}>{children}</div>;
}
