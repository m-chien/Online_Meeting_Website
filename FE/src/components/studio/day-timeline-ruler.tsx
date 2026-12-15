"use client";

import * as React from "react";
import { Clock } from "lucide-react";
import { StationMeeting } from "@/lib/station-data";
import { cn } from "@/lib/utils";

interface DayTimelineRulerProps {
  meetings: StationMeeting[];
  hoveredMeetingId: string | null;
  onHoverMeeting: (id: string | null) => void;
  onSelectMeeting: (id: string) => void;
  isVietnamese: boolean;
}

const HOUR_MARKS = [0, 3, 6, 9, 12, 15, 18, 21, 24];

function getMinutesOfDay(meeting: StationMeeting): number {
  const parts = meeting.departureHHMM.split(":");
  const h = Number(parts[0]);
  const m = Number(parts[1]);
  if (Number.isFinite(h) && Number.isFinite(m)) {
    return Math.max(0, Math.min(1439, h * 60 + m));
  }
  const dt = new Date(meeting.scheduledTimestamp);
  return dt.getHours() * 60 + dt.getMinutes();
}

/**
 * Interactive 24-Hour Day Timeline Ruler.
 * Displays meetings along the real clock with a moving current-time needle in Dusty Clay.
 * Hover highlights the corresponding RoomDoorplateCard below; click smoothly scrolls to it.
 */
export function DayTimelineRuler({
  meetings,
  hoveredMeetingId,
  onHoverMeeting,
  onSelectMeeting,
  isVietnamese,
}: DayTimelineRulerProps) {
  const [nowMinutes, setNowMinutes] = React.useState<number | null>(null);

  React.useEffect(() => {
    const syncNow = () => {
      const d = new Date();
      setNowMinutes(d.getHours() * 60 + d.getMinutes());
    };
    syncNow();
    const timer = window.setInterval(syncNow, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const nowPercent = nowMinutes !== null ? (nowMinutes / 1440) * 100 : null;
  const nowHHMM =
    nowMinutes !== null
      ? `${String(Math.floor(nowMinutes / 60)).padStart(2, "0")}:${String(
          nowMinutes % 60
        ).padStart(2, "0")}`
      : "--:--";

  // Sort chronologically and assign alternating rows so adjacent blocks stay legible
  const timelineBlocks = React.useMemo(() => {
    const sorted = [...meetings]
      .map((m) => ({
        meeting: m,
        minute: getMinutesOfDay(m),
      }))
      .sort((a, b) => a.minute - b.minute);

    return sorted.map((item, idx) => {
      const leftPct = Math.min(86, Math.max(0.5, (item.minute / 1440) * 100));
      const row = idx % 2;
      return {
        ...item,
        leftPct,
        row,
      };
    });
  }, [meetings]);

  return (
    <section
      aria-label={isVietnamese ? "Thước giờ họp hôm nay" : "Today's meeting timeline"}
      className="studio-card rounded-2xl p-4 sm:p-5 space-y-3"
    >
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-accent shrink-0" />
          <h2 className="text-xs font-bold uppercase tracking-wider text-ink font-mono">
            {isVietnamese ? "Thước giờ họp hôm nay (24h)" : "Today's 24h Room Timeline"}
          </h2>
          <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded-full bg-coral-soft text-[#A34B42] dark:text-[#E59990] tabular-nums">
            {nowHHMM}
          </span>
        </div>

        <div className="flex items-center gap-3 text-[11px] text-ink-soft">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-coral" />
            {isVietnamese ? "Đang họp" : "Live"}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-accent" />
            {isVietnamese ? "Sắp tới" : "Scheduled"}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-brass" />
            {isVietnamese ? "Đã kết thúc" : "Ended"}
          </span>
        </div>
      </div>

      {/* Scrollable 24h Architectural Ruler */}
      <div className="overflow-x-auto pb-1">
        <div className="min-w-[640px] space-y-1.5">
          {/* Hour Labels */}
          <div className="relative h-4 text-[10px] font-mono text-ink-soft select-none">
            {HOUR_MARKS.map((hr) => {
              const pct = (hr / 24) * 100;
              return (
                <span
                  key={hr}
                  style={{ left: `${pct}%` }}
                  className={cn(
                    "absolute top-0 tabular-nums",
                    hr === 0
                      ? "translate-x-0"
                      : hr === 24
                      ? "-translate-x-full"
                      : "-translate-x-1/2"
                  )}
                >
                  {String(hr).padStart(2, "0")}:00
                </span>
              );
            })}
          </div>

          {/* Track Canvas */}
          <div className="relative h-20 rounded-xl bg-paper-deep/75 border border-line overflow-hidden">
            {/* Vertical Hour Hairlines */}
            {HOUR_MARKS.slice(1, -1).map((hr) => (
              <span
                key={hr}
                aria-hidden="true"
                style={{ left: `${(hr / 24) * 100}%` }}
                className="absolute top-0 bottom-0 w-px bg-line/85 pointer-events-none"
              />
            ))}

            {/* Center horizontal lane divider */}
            <span
              aria-hidden="true"
              className="absolute left-0 right-0 top-1/2 h-px bg-line/60 pointer-events-none"
            />

            {/* Empty State Hint */}
            {timelineBlocks.length === 0 && (
              <div className="absolute inset-0 flex items-center justify-center text-xs text-ink-soft">
                {isVietnamese
                  ? "Chưa có khung giờ họp nào trong ngày hôm nay."
                  : "No meetings plotted on today's timeline yet."}
              </div>
            )}

            {/* Interactive Meeting Blocks */}
            {timelineBlocks.map(({ meeting, leftPct, row }) => {
              const isLive = meeting.status === "in_progress";
              const isUpcoming = meeting.status === "upcoming";
              const isActive = hoveredMeetingId === meeting.id;

              return (
                <button
                  key={meeting.id}
                  type="button"
                  onMouseEnter={() => onHoverMeeting(meeting.id)}
                  onMouseLeave={() => onHoverMeeting(null)}
                  onFocus={() => onHoverMeeting(meeting.id)}
                  onBlur={() => onHoverMeeting(null)}
                  onClick={() => onSelectMeeting(meeting.id)}
                  style={{ left: `${leftPct}%` }}
                  title={`${meeting.departureHHMM} · ${meeting.title} (${meeting.roomId})`}
                  className={cn(
                    "absolute w-[13.5%] min-w-[92px] max-w-[155px] h-7 px-2 rounded-lg text-[11px] font-semibold flex items-center gap-1.5 transition-all cursor-pointer border text-left",
                    row === 0 ? "top-1.5" : "bottom-1.5",
                    isLive
                      ? "bg-coral text-coral-ink border-coral"
                      : isUpcoming
                      ? "bg-accent text-accent-ink border-accent"
                      : "bg-paper text-ink-soft border-line hover:text-ink",
                    isActive &&
                      "z-20 scale-[1.03] ring-2 ring-offset-1 ring-ink/35 shadow-sm"
                  )}
                >
                  <span className="font-mono text-[10px] opacity-85 shrink-0 tabular-nums">
                    {meeting.departureHHMM}
                  </span>
                  <span className="truncate">{meeting.title}</span>
                </button>
              );
            })}

            {/* Current-Time Dusty Clay Needle */}
            {nowPercent !== null && (
              <div
                aria-hidden="true"
                style={{ left: `${nowPercent}%` }}
                className="absolute top-0 bottom-0 z-10 pointer-events-none flex flex-col items-center -translate-x-1/2"
              >
                <span className="w-2.5 h-2.5 rounded-full bg-coral border-2 border-paper -mt-0.5 shrink-0" />
                <span className="w-[1.5px] flex-1 bg-coral/85" />
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
