"use client";

import * as React from "react";
import { motion, useMotionValue, useSpring, useTransform } from "motion/react";
import { EDITORIAL_SPRING, useMotionBudget } from "@/lib/motion";
import { cn } from "@/lib/utils";

interface MagneticButtonProps {
  children: React.ReactNode;
  className?: string;
  radius?: number;
  maxPull?: number;
}

/**
 * Magnetic CTA wrapper (attracts up to 10px when pointer is within 80px; full budget only).
 * Hard shadow shifts inversely to accentuate tactile paper lift.
 */
export function MagneticButton({
  children,
  className,
  radius = 80,
  maxPull = 10,
}: MagneticButtonProps) {
  const budget = useMotionBudget();
  const ref = React.useRef<HTMLDivElement | null>(null);

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const x = useSpring(rawX, EDITORIAL_SPRING);
  const y = useSpring(rawY, EDITORIAL_SPRING);

  const shadowX = useTransform(x, (v) => `${(4 - v * 0.25).toFixed(1)}px`);
  const shadowY = useTransform(y, (v) => `${(4 - v * 0.25).toFixed(1)}px`);

  React.useEffect(() => {
    if (budget !== "full") {
      rawX.set(0);
      rawY.set(0);
      return;
    }

    const onMouseMove = (e: MouseEvent) => {
      const el = ref.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      const dist = Math.hypot(dx, dy);

      if (dist < radius && dist > 0) {
        const pull = (1 - dist / radius) * maxPull;
        rawX.set((dx / dist) * pull);
        rawY.set((dy / dist) * pull);
      } else {
        rawX.set(0);
        rawY.set(0);
      }
    };

    window.addEventListener("mousemove", onMouseMove, { passive: true });
    return () => window.removeEventListener("mousemove", onMouseMove);
  }, [budget, radius, maxPull, rawX, rawY]);

  if (budget !== "full") {
    return <div className={cn("inline-block", className)}>{children}</div>;
  }

  return (
    <motion.div
      ref={ref}
      style={{
        x,
        y,
        ["--mag-sx" as string]: shadowX,
        ["--mag-sy" as string]: shadowY,
      }}
      className={cn(
        "inline-block will-change-transform [&>button]:[box-shadow:var(--mag-sx,2px)_var(--mag-sy,2px)_0_0_var(--shadow-ink)]",
        className
      )}
    >
      {children}
    </motion.div>
  );
}
