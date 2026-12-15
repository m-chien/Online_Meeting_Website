"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

const ACTIVE_LEVELS = [3, 5, 6, 4, 7, 5, 4, 7, 6, 5, 8, 6, 4, 6, 5, 3];
const IDLE_LEVELS = [2, 3, 2, 4, 3, 2, 3, 4, 3, 2, 3, 4, 2, 3, 2, 2];
const TOTAL_STEPS = 8;

interface VoiceSpectrumProps {
  active?: boolean;
  bands?: number;
  className?: string;
  heightClass?: string;
}

/**
 * Interactive WebRTC Audio Spectrum Meter (Pistachio -> Raw Ochre -> Dusty Clay).
 * Responds to pointer hover to simulate live microphone input check.
 */
export function VoiceSpectrum({
  active = true,
  bands = 16,
  className = "",
  heightClass = "h-11",
}: VoiceSpectrumProps) {
  const [hoveredIdx, setHoveredIdx] = React.useState<number | null>(null);
  const [tick, setTick] = React.useState(0);

  React.useEffect(() => {
    const interval = window.setInterval(
      () => {
        setTick((prev) => (prev + 1) % 16);
      },
      active ? 240 : 540
    );
    return () => window.clearInterval(interval);
  }, [active]);

  const indices = React.useMemo(
    () => Array.from({ length: bands }, (_, i) => i),
    [bands]
  );

  return (
    <div
      className={cn(
        "flex items-end gap-[4px] select-none px-3 py-2 rounded-xl bg-paper-deep border border-line",
        heightClass,
        className
      )}
      onMouseLeave={() => setHoveredIdx(null)}
      aria-hidden="true"
    >
      {indices.map((idx) => {
        const wave = ((idx * 3 + tick) % 5) - 2;
        let litCount = active
          ? ACTIVE_LEVELS[idx % ACTIVE_LEVELS.length] + Math.round(wave * 0.6)
          : IDLE_LEVELS[idx % IDLE_LEVELS.length] + (wave > 0 ? 1 : 0);

        if (hoveredIdx !== null) {
          const dist = Math.abs(hoveredIdx - idx);
          if (dist === 0) litCount = TOTAL_STEPS;
          else if (dist === 1) litCount = Math.max(litCount, TOTAL_STEPS - 2);
          else if (dist === 2) litCount = Math.max(litCount, TOTAL_STEPS - 4);
        }

        litCount = Math.max(1, Math.min(TOTAL_STEPS, litCount));

        return (
          <div
            key={idx}
            onMouseEnter={() => setHoveredIdx(idx)}
            className="flex-1 h-full flex flex-col-reverse justify-between gap-[2px] cursor-crosshair"
          >
            {Array.from({ length: TOTAL_STEPS }, (_, seg) => {
              const isLit = seg < litCount;
              const segColor =
                seg >= 6 ? "bg-coral" : seg >= 4 ? "bg-brass" : "bg-accent";

              return (
                <span
                  key={seg}
                  className={cn(
                    "w-full flex-1 rounded-[2px] transition-colors duration-100",
                    isLit ? segColor : "bg-ink/[0.08] dark:bg-white/[0.08]"
                  )}
                />
              );
            })}
          </div>
        );
      })}
    </div>
  );
}
