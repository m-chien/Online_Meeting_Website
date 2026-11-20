"use client";

import * as React from "react";

export type AppTheme = "paper" | "room" | "system";

const THEME_STORAGE_KEY = "meetspace_editorial_theme";
const THEME_EVENT = "meetspace:theme-change";

function subscribeTheme(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const mq = window.matchMedia("(prefers-color-scheme: dark)");
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(THEME_EVENT, onStoreChange);
  mq.addEventListener("change", onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(THEME_EVENT, onStoreChange);
    mq.removeEventListener("change", onStoreChange);
  };
}

function getThemeSnapshot(): AppTheme {
  if (typeof window === "undefined") return "paper";
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === "paper" || saved === "room" || saved === "system") {
      return saved;
    }
  } catch {
    // Ignore storage access errors
  }
  return "paper";
}

function resolveEffectiveTheme(theme: AppTheme): "paper" | "room" {
  if (theme === "room") return "room";
  if (theme === "paper") return "paper";
  if (typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: dark)").matches) {
    return "room";
  }
  return "paper";
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const theme = React.useSyncExternalStore(
    subscribeTheme,
    getThemeSnapshot,
    () => "paper" as AppTheme
  );

  React.useEffect(() => {
    if (typeof document === "undefined") return;
    const resolved = resolveEffectiveTheme(theme);
    document.documentElement.setAttribute("data-theme", resolved);
  }, [theme]);

  return <>{children}</>;
}

export function useAppTheme() {
  const theme = React.useSyncExternalStore(
    subscribeTheme,
    getThemeSnapshot,
    () => "paper" as AppTheme
  );

  const effectiveTheme = resolveEffectiveTheme(theme);

  const setTheme = React.useCallback((next: AppTheme) => {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
      window.dispatchEvent(new CustomEvent(THEME_EVENT));
    } catch {
      // Ignore storage errors
    }
    const resolved = resolveEffectiveTheme(next);
    document.documentElement.setAttribute("data-theme", resolved);
  }, []);

  const togglePaperRoom = React.useCallback(() => {
    setTheme(effectiveTheme === "paper" ? "room" : "paper");
  }, [effectiveTheme, setTheme]);

  return { theme, effectiveTheme, setTheme, togglePaperRoom };
}
