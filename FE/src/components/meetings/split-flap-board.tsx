"use client";

import * as React from "react";
import NumberFlow, { NumberFlowGroup } from "@number-flow/react";
import { Volume2, VolumeX } from "lucide-react";
import { StationMeeting } from "@/lib/station-data";
import { useMotionBudget } from "@/lib/motion";
import { cn } from "@/lib/utils";

interface SplitFlapBoardProps {
  meetings: StationMeeting[];
  isVietnamese: boolean;
}

const FLAP_GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789:-";
const SOUND_PREF_KEY = "meetspace_splitflap_sound";

function normalizeStationText(input: string, maxLen: number): string {
  const clean = input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toUpperCase()
    .replace(/[^A-Z0-9 :\-\.]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (clean.length >= maxLen) {
    return clean.slice(0, maxLen);
  }
  return clean.padEnd(maxLen, " ");
}

function playMechanicalClick(audioCtxRef: React.MutableRefObject<AudioContext | null>) {
  if (typeof window === "undefined") return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioCtx();
    }
    const ctx = audioCtxRef.current;
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(1450, now);
    osc.frequency.exponentialRampToValueAtTime(320, now + 0.018);

    gain.gain.setValueAtTime(0.035, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.02);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.022);
  } catch {
    // Ignore autoplay restriction errors
  }
}

interface FlapCellProps {
  targetChar: string;
  staggerMs: number;
  cycleTrigger: number;
  soundEnabled: boolean;
  budget: "full" | "reduced" | "none";
  audioCtxRef: React.MutableRefObject<AudioContext | null>;
  isAccent?: boolean;
}

function FlapCell({
  targetChar,
  staggerMs,
  cycleTrigger,
  soundEnabled,
  budget,
  audioCtxRef,
  isAccent = false,
}: FlapCellProps) {
  const [displayChar, setDisplayChar] = React.useState(targetChar);
  const [isFlipping, setIsFlipping] = React.useState(false);

  React.useEffect(() => {
    if (budget === "none") return;

    const steps = budget === "reduced" ? 1 : 3;
    const timers: number[] = [];

    const startTimer = window.setTimeout(() => {
      for (let i = 0; i < steps; i++) {
        const stepTimer = window.setTimeout(() => {
          setIsFlipping(true);
          const glyph =
            targetChar === " " && i === steps - 1
              ? " "
              : FLAP_GLYPHS[Math.floor(Math.random() * FLAP_GLYPHS.length)];
          setDisplayChar(glyph);
        }, i * 55);
        timers.push(stepTimer);
      }

      const settleTimer = window.setTimeout(() => {
        setDisplayChar(targetChar);
        setIsFlipping(false);
        if (soundEnabled && targetChar !== " ") {
          playMechanicalClick(audioCtxRef);
        }
      }, steps * 55);
      timers.push(settleTimer);
    }, staggerMs);

    timers.push(startTimer);
    return () => {
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, [targetChar, cycleTrigger, staggerMs, soundEnabled, budget, audioCtxRef]);

  const shownChar = budget === "none" ? targetChar : displayChar;

  return (
    <span
      className={cn(
        "relative inline-flex items-center justify-center w-[13px] sm:w-[15px] h-[25px] rounded-[2px] border border-paper/15 font-mono text-[11px] sm:text-xs font-medium leading-none select-none transition-transform duration-150",
        isAccent ? "bg-accent text-accent-ink border-ink/40" : "bg-room-soft text-paper",
        isFlipping && "[transform:perspective(220px)_rotateX(-24deg)]"
      )}
    >
      <span className="relative z-10">{shownChar === " " ? "\u00A0" : shownChar}</span>
      {/* Center horizontal mechanical flap seam */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-0 right-0 top-1/2 h-px bg-black/50"
      />
    </span>
  );
}

const SOUND_EVENT = "meetspace:splitflap-sound";

function subscribeSoundPref(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(SOUND_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(SOUND_EVENT, onStoreChange);
  };
}

function getSoundPrefSnapshot(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(SOUND_PREF_KEY) === "1";
  } catch {
    return false;
  }
}

export function SplitFlapBoard({ meetings, isVietnamese }: SplitFlapBoardProps) {
  const budget = useMotionBudget();
  const audioCtxRef = React.useRef<AudioContext | null>(null);
  const soundEnabled = React.useSyncExternalStore(
    subscribeSoundPref,
    getSoundPrefSnapshot,
    () => false
  );
  const [cycleTrigger, setCycleTrigger] = React.useState(0);
  const [nowMs, setNowMs] = React.useState<number>(0);

  // Re-flip board every 30s
  React.useEffect(() => {
    if (budget === "none") return;
    const interval = window.setInterval(() => {
      setCycleTrigger((c) => c + 1);
    }, 30000);
    return () => window.clearInterval(interval);
  }, [budget]);

  // Countdown tick every second for next upcoming trip
  React.useEffect(() => {
    const initTimer = window.setTimeout(() => setNowMs(Date.now()), 0);
    const interval = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => {
      window.clearTimeout(initTimer);
      window.clearInterval(interval);
    };
  }, []);

  const toggleSound = () => {
    const next = !soundEnabled;
    try {
      window.localStorage.setItem(SOUND_PREF_KEY, next ? "1" : "0");
      window.dispatchEvent(new CustomEvent(SOUND_EVENT));
    } catch {
      // Ignore storage errors
    }
    if (next) {
      playMechanicalClick(audioCtxRef);
    }
  };

  // Pick top 3 nearest active/upcoming trips (fallback to completed if fewer than 3)
  const topThree = React.useMemo(() => {
    const priority = { in_progress: 0, upcoming: 1, completed: 2 };
    return [...meetings]
      .sort((a, b) => {
        const diff = priority[a.status] - priority[b.status];
        if (diff !== 0) return diff;
        return a.scheduledTimestamp - b.scheduledTimestamp;
      })
      .slice(0, 3);
  }, [meetings]);

  const nextUpcoming = React.useMemo(
    () =>
      meetings
        .filter((m) => m.status === "upcoming")
        .sort((a, b) => a.scheduledTimestamp - b.scheduledTimestamp)[0] || null,
    [meetings]
  );

  const countdownSec = nextUpcoming
    ? Math.max(
        0,
        Math.floor(
          (nextUpcoming.scheduledTimestamp -
            (nowMs || nextUpcoming.scheduledTimestamp - 14 * 60 * 1000)) /
            1000
        )
      )
    : 0;
  const cdHours = Math.floor(countdownSec / 3600);
  const cdMinutes = Math.floor((countdownSec % 3600) / 60);
  const cdSeconds = countdownSec % 60;

  return (
    <section
      className="bg-room text-paper border border-ink rounded-sm shadow-hard p-4 sm:p-5"
      aria-label={isVietnamese ? "Bảng giờ khởi hành hôm nay" : "Today's departure board"}
    >
      {/* Hidden accessible plain text summary */}
      <div className="sr-only">
        {topThree.map((m) => `${m.departureHHMM} ${m.title} (${m.status})`).join(". ")}
      </div>

      {/* Board Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 mb-3.5 border-b border-paper/15">
        <div className="flex items-center gap-2.5">
          <span className="w-2 h-2 rounded-full bg-moss" />
          <span className="font-mono text-xs uppercase tracking-wider text-paper/85">
            {isVietnamese ? "Bảng giờ hôm nay · 3 chuyến gần nhất" : "Today's Timetable · Next 3 Departures"}
          </span>
        </div>

        <div className="flex items-center gap-3">
          {nextUpcoming && (
            <NumberFlowGroup>
              <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-sm bg-room-soft border border-paper/15 font-mono text-xs tabular-nums">
                <span className="text-paper/65 uppercase tracking-wider text-[10px]">
                  {isVietnamese ? "Chuyến kế" : "Next"}
                </span>
                <span className="text-accent-ink font-medium inline-flex items-center">
                  <NumberFlow value={cdHours} format={{ minimumIntegerDigits: 2 }} />
                  <span>:</span>
                  <NumberFlow value={cdMinutes} format={{ minimumIntegerDigits: 2 }} />
                  <span>:</span>
                  <NumberFlow value={cdSeconds} format={{ minimumIntegerDigits: 2 }} />
                </span>
              </div>
            </NumberFlowGroup>
          )}

          <button
            type="button"
            onClick={toggleSound}
            aria-pressed={soundEnabled}
            className="editorial-focus inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm border border-paper/20 bg-room-soft hover:border-paper/45 text-paper/80 hover:text-paper font-mono text-[11px] uppercase tracking-wider transition-colors cursor-pointer"
            title={isVietnamese ? "Bật hoặc tắt âm thanh bảng lật" : "Toggle split-flap sound"}
          >
            {soundEnabled ? (
              <Volume2 className="w-3.5 h-3.5 text-accent" strokeWidth={1.5} />
            ) : (
              <VolumeX className="w-3.5 h-3.5 text-paper/60" strokeWidth={1.5} />
            )}
            <span className="hidden sm:inline">
              {soundEnabled
                ? isVietnamese
                  ? "Âm: Bật"
                  : "Sound: On"
                : isVietnamese
                ? "Âm: Tắt"
                : "Sound: Off"}
            </span>
          </button>
        </div>
      </div>

      {/* Mechanical Split-Flap Rows (aria-live="off") */}
      <div className="space-y-2.5 overflow-x-auto" aria-live="off">
        {topThree.length === 0 ? (
          <div className="py-4 text-center font-mono text-xs text-paper/60 uppercase tracking-wider">
            {isVietnamese ? "Chưa có chuyến nào trên bảng giờ" : "No departures scheduled"}
          </div>
        ) : (
          topThree.map((m, rowIdx) => {
            const timeStr = normalizeStationText(m.departureHHMM, 5);
            const titleStr = normalizeStationText(m.title, 24);
            const statusStr =
              m.status === "in_progress"
                ? normalizeStationText(isVietnamese ? "DANG DI" : "LIVE", 8)
                : m.status === "upcoming"
                ? normalizeStationText(isVietnamese ? "SAP DI" : "SOON", 8)
                : normalizeStationText(isVietnamese ? "DA DEN" : "DONE", 8);

            const baseDelay = rowIdx * 90;

            return (
              <div
                key={m.id}
                className="flex items-center justify-between gap-3 min-w-[610px] py-1"
              >
                {/* Time + Title */}
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-[2px]">
                    {timeStr.split("").map((ch, idx) => (
                      <FlapCell
                        key={`t-${idx}`}
                        targetChar={ch}
                        staggerMs={baseDelay + idx * 25}
                        cycleTrigger={cycleTrigger}
                        soundEnabled={soundEnabled && idx === 0}
                        budget={budget}
                        audioCtxRef={audioCtxRef}
                      />
                    ))}
                  </div>

                  <div className="flex items-center gap-[2px]">
                    {titleStr.split("").map((ch, idx) => (
                      <FlapCell
                        key={`n-${idx}`}
                        targetChar={ch}
                        staggerMs={baseDelay + (idx + 5) * 25}
                        cycleTrigger={cycleTrigger}
                        soundEnabled={soundEnabled && idx % 6 === 0}
                        budget={budget}
                        audioCtxRef={audioCtxRef}
                      />
                    ))}
                  </div>
                </div>

                {/* Status Flap */}
                <div className="flex items-center gap-[2px]">
                  {statusStr.split("").map((ch, idx) => (
                    <FlapCell
                      key={`s-${idx}`}
                      targetChar={ch}
                      staggerMs={baseDelay + (idx + 29) * 25}
                      cycleTrigger={cycleTrigger}
                      soundEnabled={false}
                      budget={budget}
                      audioCtxRef={audioCtxRef}
                      isAccent={m.status === "in_progress"}
                    />
                  ))}
                </div>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
