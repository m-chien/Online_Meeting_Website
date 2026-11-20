"use client";

import * as React from "react";
import { usePathname } from "next/navigation";

export type MotionBudget = "full" | "reduced" | "none";

/** Primary Editorial easing curve */
export const EDITORIAL_EASE = [0.22, 1, 0.36, 1] as const;
export const EDITORIAL_EASE_CSS = "cubic-bezier(0.22, 1, 0.36, 1)";

/** Standard durations in seconds and milliseconds */
export const DURATION = {
  micro: 0.18,
  state: 0.32,
  enter: 0.7,
} as const;

export const DURATION_MS = {
  micro: 180,
  state: 320,
  enter: 700,
} as const;

/** Single controlled spring (no bounce / overshoot) */
export const EDITORIAL_SPRING = {
  type: "spring" as const,
  stiffness: 260,
  damping: 30,
};

/** GPU-only transition presets (transform, opacity, clip-path only) */
export const TRANSITION_MICRO = {
  duration: DURATION.micro,
  ease: EDITORIAL_EASE,
};

export const TRANSITION_STATE = {
  duration: DURATION.state,
  ease: EDITORIAL_EASE,
};

export const TRANSITION_ENTER = {
  duration: DURATION.enter,
  ease: EDITORIAL_EASE,
};

/**
 * Active call rooms reserve CPU/GPU strictly for WebRTC video streams.
 */
export function isMeetingRoomPath(pathname: string | null | undefined): boolean {
  if (!pathname) return false;
  return pathname.startsWith("/meeting") || pathname.startsWith("/room");
}

function readClientMotionBudget(): MotionBudget {
  if (typeof window === "undefined") return "reduced";

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return "none";
  }

  const nav = navigator as Navigator & { deviceMemory?: number };
  const lowCores =
    typeof navigator.hardwareConcurrency === "number" &&
    navigator.hardwareConcurrency <= 4;
  const lowMemory =
    typeof nav.deviceMemory === "number" && nav.deviceMemory <= 4;
  const isMobileViewport = window.matchMedia("(max-width: 767px)").matches;
  const isCoarsePointer = window.matchMedia("(pointer: coarse)").matches;

  if (lowCores || lowMemory || isMobileViewport || isCoarsePointer) {
    return "reduced";
  }

  return "full";
}

let cachedBudget: MotionBudget = "reduced";

function subscribeMotionBudget(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};

  const update = () => {
    const next = readClientMotionBudget();
    if (next !== cachedBudget) {
      cachedBudget = next;
      onStoreChange();
    }
  };

  cachedBudget = readClientMotionBudget();

  const mqReduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const mqMobile = window.matchMedia("(max-width: 767px)");
  const mqPointer = window.matchMedia("(pointer: coarse)");

  mqReduced.addEventListener("change", update);
  mqMobile.addEventListener("change", update);
  mqPointer.addEventListener("change", update);
  window.addEventListener("resize", update, { passive: true });

  return () => {
    mqReduced.removeEventListener("change", update);
    mqMobile.removeEventListener("change", update);
    mqPointer.removeEventListener("change", update);
    window.removeEventListener("resize", update);
  };
}

function getClientMotionSnapshot(): MotionBudget {
  if (typeof window !== "undefined") {
    cachedBudget = readClientMotionBudget();
  }
  return cachedBudget;
}

function getServerMotionSnapshot(): MotionBudget {
  return "reduced";
}

/**
 * Returns `'full' | 'reduced' | 'none'` cleanly without hydration mismatch:
 * - `'none'` for prefers-reduced-motion
 * - `'reduced'` inside active call rooms (`/meeting/*`, `/room/*`), mobile, or <=4 cores / <=4GB RAM
 * - `'full'` on capable desktop devices outside call rooms
 */
export function useMotionBudget(): MotionBudget {
  const pathname = usePathname();
  const hardwareBudget = React.useSyncExternalStore(
    subscribeMotionBudget,
    getClientMotionSnapshot,
    getServerMotionSnapshot
  );

  if (hardwareBudget === "none") return "none";
  if (isMeetingRoomPath(pathname)) return "reduced";
  return hardwareBudget;
}

/**
 * Safe one-time per-session gate for dramatic page entrance animations.
 */
export function hasPlayedSessionIntro(key: string): boolean {
  if (typeof window === "undefined") return true;
  try {
    return window.sessionStorage.getItem(key) === "1";
  } catch {
    return false;
  }
}

export function markSessionIntroPlayed(key: string): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(key, "1");
  } catch {
    // Ignore storage quota errors
  }
}
