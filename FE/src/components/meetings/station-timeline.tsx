"use client";

import * as React from "react";
import { StationMeeting } from "@/lib/station-data";
import { cn } from "@/lib/utils";

interface StationTimelineProps {
  meetings: StationMeeting[];
  isVietnamese: boolean;
  hoveredRoomId: string | null;
  onHoverRoom: (roomId: string | null) => void;
  onSelectRoom: (roomId: string) => void;
}

const HOURS = [0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24];

function getMinuteOfDay(timestamp: number): number {
  const d = new Date(timestamp);
  return d.getHours() * 60 + d.getMinutes();
}

export function StationTimeline({
  meetings,
  isVietnamese,
  hoveredRoomId,
  onHoverRoom,
  onSelectRoom,
}: StationTimelineProps) {
  const [needleMinute, setNeedleMinute] = React.useState<number>(10 * 60);

  React.useEffect(() => {
    const syncNeedle = () => {
      const now = new Date();
      setNeedleMinute(now.getHours() * 60 + now.getMinutes());
    };
    const initTimer = window.setTimeout(syncNeedle, 0);
    const interval = window.setInterval(syncNeedle, 60000);
    return () => {
      window.clearTimeout(initTimer);
      window.clearInterval(interval);
    };
  }, []);

  // Allocate unlimited non-overlapping rows dynamically based on a generous 240-minute gap
  // so dense evening schedules stack neatly without ever colliding horizontally.
  const { placedMeetings, laneCount } = React.useMemo(() => {
    const sorted = [...meetings].sort(
      (a, b) => getMinuteOfDay(a.scheduledTimestamp) - getMinuteOfDay(b.scheduledTimestamp)
    );
    const laneLastMin: number[] = [];
    const minGapMinutes = 240;

    const items = sorted.map((m) => {
      const mins = getMinuteOfDay(m.scheduledTimestamp);
      let lane = laneLastMin.findIndex((last) => mins - last >= minGapMinutes);
      if (lane === -1) {
        lane = laneLastMin.length;
        laneLastMin.push(mins);
      } else {
        laneLastMin[lane] = mins;
      }
      return { meeting: m, mins, lane };
    });

    return { placedMeetings: items, laneCount: Math.max(1, laneLastMin.length) };
  }, [meetings]);

  const rowPitch = 28;
  const trackHeight = Math.max(56, laneCount * rowPitch + 18);
  const needlePercent = Math.min(99.5, Math.max(0.5, (needleMinute / 1440) * 100));

  return (
    <section
      aria-label={isVietnamese ? "Dòng thời gian hôm nay" : "Today's 24-hour timeline"}
      className="bg-paper border border-ink rounded-sm shadow-hard-sm p-3.5 sm:p-4"
    >
      <div className="flex items-center justify-between gap-2 pb-2.5 mb-2 border-b border-line">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-accent" />
          <span className="font-mono text-[11px] uppercase tracking-wider text-ink font-medium">
            {isVietnamese ? "Dòng thời gian hôm nay · 24h" : "Today's Schedule Ruler · 24h"}
          </span>
        </div>
        <span className="font-mono text-[11px] text-ink-soft tabular-nums">
          {String(Math.floor(needleMinute / 60)).padStart(2, "0")}:
          {String(needleMinute % 60).padStart(2, "0")}
        </span>
      </div>

      {/* Horizontal scroll container on narrow viewports */}
      <div className="overflow-x-auto pb-1">
        <div className="relative min-w-[720px] px-6 pt-2 pb-6">
          {/* 24h Ruler Tick Marks */}
          <div
            style={{ height: `${trackHeight}px` }}
            className="relative border-b border-line flex items-end"
          >
            {HOURS.map((h) => {
              const leftPct = (h / 24) * 100;
              return (
                <div
                  key={h}
                  style={{ left: `${leftPct}%` }}
                  className="absolute bottom-0 -translate-x-1/2 flex flex-col items-center pointer-events-none"
                >
                  <span className="h-2.5 w-px bg-ink/45" />
                  <span className="font-mono text-[10px] text-ink-soft mt-1 tabular-nums translate-y-4">
                    {String(h).padStart(2, "0")}h
                  </span>
                </div>
              );
            })}

            {/* Intermediate odd hour fine ticks */}
            {Array.from({ length: 12 }).map((_, idx) => {
              const h = idx * 2 + 1;
              const leftPct = (h / 24) * 100;
              return (
                <span
                  key={`half-${h}`}
                  style={{ left: `${leftPct}%` }}
                  className="absolute bottom-0 h-1.5 w-px bg-line pointer-events-none"
                />
              );
            })}

            {/* Current Time Accent Needle */}
            <div
              aria-hidden="true"
              style={{
                left: "0%",
                transform: `translateX(${needlePercent}%)`,
                width: "100%",
              }}
              className="pointer-events-none absolute inset-y-0 left-0 will-change-transform z-10"
            >
              <div className="relative h-full">
                <span className="absolute top-0 bottom-0 left-0 w-[1.5px] bg-accent" />
                <span className="absolute -top-1 left-0 -translate-x-1/2 w-2 h-2 rounded-full bg-accent border border-ink" />
              </div>
            </div>

            {/* Meeting Markers + Drop Stems (zero overlap across dynamic lanes) */}
            {placedMeetings.map(({ meeting: m, mins, lane }) => {
              const rawPct = (mins / 1440) * 100;
              const isNearRight = rawPct > 84;
              const isNearLeft = rawPct < 12;
              const topPx = 2 + lane * rowPitch;
              const isLive = m.status === "in_progress";
              const isCompleted = m.status === "completed";
              const isHovered = hoveredRoomId === m.roomId;

              return (
                <React.Fragment key={m.id}>
                  {/* Exact departure minute pin & vertical stem down to ruler */}
                  <span
                    aria-hidden="true"
                    style={{
                      left: `${rawPct}%`,
                      top: `${topPx + 20}px`,
                      bottom: "0px",
                    }}
                    className="pointer-events-none absolute w-px bg-ink/25"
                  />
                  <span
                    aria-hidden="true"
                    style={{ left: `${rawPct}%` }}
                    className={cn(
                      "pointer-events-none absolute -bottom-[3px] -translate-x-1/2 w-1.5 h-1.5 rounded-full border border-ink",
                      isLive ? "bg-accent" : isCompleted ? "bg-paper-deep" : "bg-paper"
                    )}
                  />

                  <button
                    type="button"
                    onMouseEnter={() => onHoverRoom(m.roomId)}
                    onMouseLeave={() => onHoverRoom(null)}
                    onFocus={() => onHoverRoom(m.roomId)}
                    onBlur={() => onHoverRoom(null)}
                    onClick={() => onSelectRoom(m.roomId)}
                    style={{
                      left: `${rawPct}%`,
                      top: `${topPx}px`,
                    }}
                    title={`${m.departureHHMM} · ${m.title}`}
                    className={cn(
                      "editorial-focus absolute h-[22px] px-2 rounded-sm border font-mono text-[10px] whitespace-nowrap transition-transform duration-150 cursor-pointer flex items-center gap-1.5 z-20",
                      isNearRight
                        ? "-translate-x-full"
                        : isNearLeft
                        ? "translate-x-0"
                        : "-translate-x-1/2",
                      isLive
                        ? "bg-accent text-accent-ink border-ink shadow-[1px_1px_0_0_var(--shadow-ink)]"
                        : isCompleted
                        ? "bg-paper-deep text-ink-soft border-line hover:border-ink"
                        : "bg-paper text-ink border-ink/70 hover:border-ink",
                      isHovered && "scale-[1.04] border-accent ring-1 ring-accent z-30"
                    )}
                  >
                    <span
                      className={cn(
                        "w-1.5 h-1.5 rounded-full shrink-0",
                        isLive ? "bg-moss" : isCompleted ? "bg-ink-soft/50" : "bg-accent"
                      )}
                    />
                    <span className="text-[9px] opacity-80 tabular-nums">{m.departureHHMM}</span>
                    <span className="max-w-[96px] truncate font-medium">{m.roomId}</span>
                  </button>
                </React.Fragment>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
