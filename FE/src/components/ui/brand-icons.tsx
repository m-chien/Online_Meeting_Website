import * as React from "react";

export function MeetSpaceLogo({ className = "w-8 h-8" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Pistachio Ceramic Architectural Tile */}
      <rect x="2" y="2" width="36" height="36" rx="11" fill="#DDECE6" stroke="#BBD6CB" strokeWidth="1.2" />
      {/* Meeting Room / Camera Body */}
      <rect x="8.5" y="12.5" width="16.5" height="15" rx="4" fill="#2E6254" />
      {/* Camera Lens Wing */}
      <path
        d="M25.8 17.4L30.8 14.3C31.5 13.9 32.4 14.4 32.4 15.2V24.8C32.4 25.6 31.5 26.1 30.8 25.7L25.8 22.6V17.4Z"
        fill="#2E6254"
      />
      {/* Warm Porcelain Architectural Window Accent */}
      <rect x="11.8" y="16" width="6.2" height="8" rx="2" fill="#FCFBF8" fillOpacity="0.92" />
      {/* Dusty Clay Live Presence Indicator */}
      <circle cx="21.3" cy="17.2" r="2" fill="#C76D63" />
    </svg>
  );
}

export function VoiceWaveBars({
  className = "h-4",
  barClassName = "bg-moss",
}: {
  className?: string;
  barClassName?: string;
}) {
  return (
    <div className={`flex items-center gap-[2.5px] ${className}`} aria-hidden="true">
      <span
        className={`w-[2.5px] h-2 rounded-full animate-mic-tick ${barClassName}`}
        style={{ animationDelay: "0ms" }}
      />
      <span
        className={`w-[2.5px] h-3.5 rounded-full animate-mic-tick ${barClassName}`}
        style={{ animationDelay: "150ms" }}
      />
      <span
        className={`w-[2.5px] h-2.5 rounded-full animate-mic-tick ${barClassName}`}
        style={{ animationDelay: "300ms" }}
      />
      <span
        className={`w-[2.5px] h-3 rounded-full animate-mic-tick ${barClassName}`}
        style={{ animationDelay: "450ms" }}
      />
    </div>
  );
}
