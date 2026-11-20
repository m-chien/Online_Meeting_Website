"use client";

import { usePathname } from "next/navigation";
import { EDITORIAL_EASE_CSS, isMeetingRoomPath, useMotionBudget } from "@/lib/motion";

/**
 * Navigates using View Transitions API paired with a warm accent clip-path wipe,
 * falling back cleanly to a 200ms fade when unsupported or reduced-motion.
 */
export function navigateWithStationWipe(
  href: string,
  navigateFn: (url: string) => void,
  ticketEl?: HTMLElement | null
) {
  if (typeof window === "undefined" || typeof document === "undefined") {
    navigateFn(href);
    return;
  }

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduced) {
    navigateFn(href);
    return;
  }

  // Trigger brief accent clip-path wipe layer
  const wipe = document.createElement("div");
  wipe.setAttribute("aria-hidden", "true");
  wipe.style.position = "fixed";
  wipe.style.inset = "0";
  wipe.style.zIndex = "9999";
  wipe.style.pointerEvents = "none";
  wipe.style.backgroundColor = "#C4502B";
  wipe.style.clipPath = "inset(100% 0% 0% 0%)";
  wipe.style.transition = `clip-path 240ms ${EDITORIAL_EASE_CSS}, opacity 200ms ${EDITORIAL_EASE_CSS}`;
  document.body.appendChild(wipe);

  if (ticketEl) {
    ticketEl.style.transform = "scale(1.02)";
  }

  const runNav = () => {
    const docWithVT = document as Document & {
      startViewTransition?: (cb: () => void) => { finished: Promise<void> };
    };
    if (typeof docWithVT.startViewTransition === "function") {
      docWithVT.startViewTransition(() => {
        navigateFn(href);
      });
    } else {
      navigateFn(href);
    }
  };

  requestAnimationFrame(() => {
    wipe.style.clipPath = "inset(0% 0% 0% 0%)";
    window.setTimeout(() => {
      runNav();
      wipe.style.backgroundColor = "#F4EEE3";
      wipe.style.opacity = "0";
      window.setTimeout(() => {
        wipe.remove();
      }, 220);
    }, 200);
  });
}

export function useIsRoomTransitionDisabled(): boolean {
  const pathname = usePathname();
  const budget = useMotionBudget();
  return budget === "none" || isMeetingRoomPath(pathname);
}
