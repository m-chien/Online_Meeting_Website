"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Editorial MeetSpace monogram (paper background, ink camera line-art, single accent lens dot)
 */
export function MeetSpaceLogo({ className = "w-9 h-9" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect x="1" y="1" width="38" height="38" rx="3" fill="#F4EEE3" stroke="#1F1B16" strokeWidth="2" />
      <rect x="8.5" y="13" width="16" height="14" rx="2" stroke="#1F1B16" strokeWidth="1.75" fill="#EAE1D0" />
      <path
        d="M25.5 16.5L31.5 13.5V26.5L25.5 23.5V16.5Z"
        stroke="#1F1B16"
        strokeWidth="1.75"
        strokeLinejoin="round"
        fill="#F4EEE3"
      />
      <circle cx="16.5" cy="20" r="3" fill="#C4502B" />
    </svg>
  );
}

/**
 * Monochrome 3-bar audio equalizer for active speakers
 */
export function VoiceWaveBars({
  className,
  barClassName = "bg-accent",
}: {
  className?: string;
  barClassName?: string;
}) {
  return (
    <span className={cn("inline-flex items-end gap-[2px] h-3.5", className)} aria-hidden="true">
      <span className={cn("w-[2px] h-full animate-mic-tick", barClassName)} />
      <span className={cn("w-[2px] h-2.5 animate-mic-tick [animation-delay:140ms]", barClassName)} />
      <span className={cn("w-[2px] h-3 animate-mic-tick [animation-delay:280ms]", barClassName)} />
    </span>
  );
}
