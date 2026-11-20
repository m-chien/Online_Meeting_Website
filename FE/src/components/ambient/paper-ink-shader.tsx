"use client";

import * as React from "react";

/**
 * Lightweight Editorial ink-wash backdrop reacting automatically to Giấy ấm / Phòng tối ấm tokens.
 */
export function PaperInkShader() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-paper transition-colors duration-200"
      style={{
        backgroundImage:
          "radial-gradient(640px circle at 88% 10%, color-mix(in srgb, var(--accent) 8%, transparent), transparent 65%), linear-gradient(180deg, var(--paper) 0%, color-mix(in srgb, var(--paper) 92%, var(--paper-deep)) 100%)",
      }}
    />
  );
}
