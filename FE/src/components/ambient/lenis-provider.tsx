"use client";

import * as React from "react";
import { useMotionBudget } from "@/lib/motion";

interface LenisScrollTargetEventDetail {
  target: HTMLElement | number;
}

/**
 * Smooth scroll-to-ticket helper for the dashboard main pane.
 * Uses native GPU-safe scrolling inside nested overflow containers to avoid sticky-header jitter.
 */
export function useDashboardLenis(scrollContainerRef: React.RefObject<HTMLElement | null>) {
  const budget = useMotionBudget();

  React.useEffect(() => {
    const wrapper = scrollContainerRef.current;
    if (!wrapper) return;

    const handleScrollEvent = (ev: Event) => {
      const detail = (ev as CustomEvent<LenisScrollTargetEventDetail>).detail;
      if (!detail?.target) return;
      if (typeof detail.target !== "number") {
        detail.target.scrollIntoView({
          behavior: budget === "none" ? "auto" : "smooth",
          block: "center",
        });
      }
    };

    window.addEventListener("meetspace:scroll-to", handleScrollEvent);
    return () => window.removeEventListener("meetspace:scroll-to", handleScrollEvent);
  }, [budget, scrollContainerRef]);
}
