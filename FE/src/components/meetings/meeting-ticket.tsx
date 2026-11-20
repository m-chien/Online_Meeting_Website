"use client";

import * as React from "react";
import Link from "next/link";
import { motion, useMotionValue, useSpring } from "motion/react";
import NumberFlow, { NumberFlowGroup } from "@number-flow/react";
import { ArrowRight, Clock, Volume2 } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { StationMeeting } from "@/lib/station-data";
import { EDITORIAL_SPRING, useMotionBudget } from "@/lib/motion";
import { cn, getInitials } from "@/lib/utils";

interface MeetingTicketProps {
  meeting: StationMeeting;
  isVietnamese: boolean;
  isHighlighted?: boolean;
  onCopyLink: (roomId: string) => void;
  isCopied: boolean;
  onBoardTrain?: (roomId: string, cardEl: HTMLElement | null) => void;
}

function getCountdownParts(targetTimestamp: number, nowMs: number) {
  const diffSec = Math.max(0, Math.floor((targetTimestamp - nowMs) / 1000));
  const hours = Math.floor(diffSec / 3600);
  const minutes = Math.floor((diffSec % 3600) / 60);
  const seconds = diffSec % 60;
  return { hours, minutes, seconds, diffSec };
}

/**
 * Animated SVG Copy -> Check morph (200ms stroke & scale transition)
 */
function CopyCheckIcon({ copied }: { copied: boolean }) {
  return (
    <span className="relative inline-flex items-center justify-center w-3.5 h-3.5" aria-hidden="true">
      <svg
        viewBox="0 0 16 16"
        fill="none"
        className={cn(
          "w-3.5 h-3.5 transition-all duration-200 ease-out",
          copied ? "opacity-0 scale-75 rotate-[-12deg]" : "opacity-100 scale-100 rotate-0"
        )}
      >
        <rect x="5.2" y="5.2" width="8.3" height="8.3" rx="1" stroke="currentColor" strokeWidth="1.4" />
        <path d="M10.8 5.2V3.3C10.8 2.86 10.44 2.5 10 2.5H3.3C2.86 2.5 2.5 2.86 2.5 3.3V10C2.5 10.44 2.86 10.8 3.3 10.8H5.2" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      </svg>
      <svg
        viewBox="0 0 16 16"
        fill="none"
        className={cn(
          "w-3.5 h-3.5 absolute inset-0 text-moss transition-all duration-200 ease-out",
          copied ? "opacity-100 scale-100" : "opacity-0 scale-75"
        )}
      >
        <path
          d="M3 8.5L6.5 12L13 4.5"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray="16"
          strokeDashoffset={copied ? "0" : "16"}
          className="transition-[stroke-dashoffset] duration-200 ease-out"
        />
      </svg>
    </span>
  );
}

export function MeetingTicket({
  meeting,
  isVietnamese,
  isHighlighted = false,
  onCopyLink,
  isCopied,
  onBoardTrain,
}: MeetingTicketProps) {
  const budget = useMotionBudget();
  const cardRef = React.useRef<HTMLElement | null>(null);
  const [inViewport, setInViewport] = React.useState(false);
  const [nowMs, setNowMs] = React.useState<number>(0);

  const isLive = meeting.status === "in_progress";
  const isUpcoming = meeting.status === "upcoming";
  const isCompleted = meeting.status === "completed";

  // 3D pointer tilt (Motion useSpring, <= 4deg, full budget only)
  const rawRotateX = useMotionValue(0);
  const rawRotateY = useMotionValue(0);
  const rotateX = useSpring(rawRotateX, EDITORIAL_SPRING);
  const rotateY = useSpring(rawRotateY, EDITORIAL_SPRING);

  // Only tick countdown on upcoming tickets after mount
  React.useEffect(() => {
    if (!isUpcoming) return;
    const initTimer = window.setTimeout(() => setNowMs(Date.now()), 0);
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => {
      window.clearTimeout(initTimer);
      window.clearInterval(timer);
    };
  }, [isUpcoming]);

  // Observe viewport visibility so live waveform CSS only runs onscreen
  React.useEffect(() => {
    const el = cardRef.current;
    if (!el || !isLive || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => setInViewport(entry.isIntersecting),
      { threshold: 0.15 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [isLive]);

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (budget !== "full" || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;

    rawRotateY.set((px - 0.5) * 7.5); // max ~3.75 deg (< 4 deg)
    rawRotateX.set((0.5 - py) * 7.5);

    cardRef.current.style.setProperty("--mx", `${(px * 100).toFixed(1)}%`);
    cardRef.current.style.setProperty("--my", `${(py * 100).toFixed(1)}%`);
  };

  const handlePointerLeave = () => {
    rawRotateX.set(0);
    rawRotateY.set(0);
  };

  const countdown = getCountdownParts(
    meeting.scheduledTimestamp,
    nowMs || meeting.scheduledTimestamp - 15 * 60 * 1000
  );
  const trainCode = `CHUYẾN ${meeting.roomId.toUpperCase()}`;
  const visiblePassengers = meeting.participants.slice(0, 3);
  const passengerCount = meeting.participants.length;

  const surfaceBodyClass = isLive
    ? "ticket-body-live border-ink"
    : isUpcoming
    ? "bg-paper border-ink"
    : "bg-paper-deep border-ink/75";

  const surfaceStubClass = isLive
    ? "ticket-stub-live border-ink"
    : isUpcoming
    ? "bg-paper-deep/65 border-ink"
    : "ticket-stub-done border-ink/75";

  return (
    <motion.article
      ref={cardRef}
      data-meeting-ticket={meeting.roomId}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={
        budget === "full"
          ? {
              rotateX,
              rotateY,
              transformPerspective: 1000,
              viewTransitionName: `ticket-${meeting.roomId}`,
            }
          : { viewTransitionName: `ticket-${meeting.roomId}` }
      }
      className={cn(
        "group relative select-none ticket-shadow-wrap will-change-transform",
        isHighlighted && "ring-2 ring-accent ring-offset-4 ring-offset-paper rounded-sm"
      )}
    >
      {/* Upper Ticket Body */}
      <div
        className={cn(
          "ticket-notched-body relative border border-b-0 rounded-t-sm p-5 min-h-[222px] flex flex-col justify-between overflow-hidden transition-colors",
          surfaceBodyClass
        )}
      >
        {/* Warm Cursor Light Sheen (8% opacity, desktop full budget only) */}
        {budget === "full" && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-200"
            style={{
              background:
                "radial-gradient(280px circle at var(--mx, 50%) var(--my, 35%), rgba(255, 246, 236, 0.42), rgba(196, 80, 43, 0.08) 45%, transparent 72%)",
            }}
          />
        )}

        {/* Top Bar: Train Number + Status Indicator */}
        <div className="relative z-10">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-ink/15">
            <span className="font-mono text-[11px] uppercase tracking-wider font-semibold text-ink bg-paper/80 border border-ink/25 px-2 py-0.5 rounded-sm truncate">
              {trainCode}
            </span>

            {isLive && (
              <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-sm bg-accent text-accent-ink border border-ink font-mono text-[10px] uppercase tracking-wider font-medium shrink-0 whitespace-nowrap">
                <span
                  className={cn(
                    "w-2 h-2 rounded-full bg-moss ring-1 ring-accent-ink/70 shrink-0",
                    budget !== "none" && "animate-led-breathe"
                  )}
                />
                <span>{isVietnamese ? "Đang đi" : "In Transit"}</span>
                {/* 5-bar waveform mini (runs only in viewport) */}
                <span
                  aria-hidden="true"
                  className={cn(
                    "inline-flex items-end gap-[2px] h-3 shrink-0",
                    inViewport && budget !== "none" && "ticket-wave-active"
                  )}
                >
                  <span className="ticket-wave-bar w-[2px] h-3 bg-accent-ink origin-bottom" />
                  <span className="ticket-wave-bar w-[2px] h-2.5 bg-accent-ink origin-bottom" />
                  <span className="ticket-wave-bar w-[2px] h-3 bg-accent-ink origin-bottom" />
                  <span className="ticket-wave-bar w-[2px] h-2 bg-accent-ink origin-bottom" />
                  <span className="ticket-wave-bar w-[2px] h-2.5 bg-accent-ink origin-bottom" />
                </span>
              </div>
            )}

            {isUpcoming && (
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-sm bg-paper-deep text-ink border border-ink/30 font-mono text-[11px] uppercase tracking-wider">
                <span className="w-1.5 h-1.5 rounded-full bg-accent" />
                <span>{isVietnamese ? "Sắp khởi hành" : "Boarding Soon"}</span>
              </span>
            )}

            {isCompleted && (
              <span
                className="inline-block px-2 py-0.5 border-2 border-ink/55 text-ink/75 font-mono text-[10px] uppercase tracking-widest font-semibold rotate-[6deg] rounded-sm bg-paper/40"
                aria-label={isVietnamese ? "Đã đến ga" : "Arrived"}
              >
                {isVietnamese ? "Đã đến" : "Arrived"}
              </span>
            )}
          </div>

          {/* Title & Description */}
          <div className="mt-3.5">
            <h3 className="font-editorial text-xl font-medium text-ink leading-snug line-clamp-2 group-hover:text-accent transition-colors">
              {meeting.title}
            </h3>
            {meeting.description && (
              <p className="text-xs text-ink-soft mt-1.5 line-clamp-2 leading-relaxed">
                {meeting.description}
              </p>
            )}
          </div>
        </div>

        {/* Bottom Metadata inside Ticket Body */}
        <div className="relative z-10 mt-4 pt-3 border-t border-ink/15 flex items-center justify-between gap-2 text-xs text-ink-soft">
          <div className="flex items-center gap-1.5 font-mono text-[11px] text-ink">
            <Clock className="w-3.5 h-3.5 text-ink-soft shrink-0" strokeWidth={1.5} />
            <span>
              {isVietnamese ? `Khởi hành ${meeting.departureHHMM}` : `Departs ${meeting.departureHHMM}`}
            </span>
          </div>

          {isUpcoming && (
            <NumberFlowGroup>
              <div
                className="inline-flex items-center gap-0.5 font-mono text-[11px] font-medium text-accent bg-accent/10 border border-accent/30 px-2 py-0.5 rounded-sm tabular-nums"
                aria-label={
                  isVietnamese
                    ? `Còn ${countdown.hours} giờ ${countdown.minutes} phút ${countdown.seconds} giây`
                    : `Departs in ${countdown.hours}h ${countdown.minutes}m ${countdown.seconds}s`
                }
              >
                <span>T-</span>
                <NumberFlow value={countdown.hours} format={{ minimumIntegerDigits: 2 }} />
                <span>:</span>
                <NumberFlow value={countdown.minutes} format={{ minimumIntegerDigits: 2 }} />
                <span>:</span>
                <NumberFlow value={countdown.seconds} format={{ minimumIntegerDigits: 2 }} />
              </div>
            </NumberFlowGroup>
          )}

          {isLive && (
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-ink">
              <Volume2 className="w-3.5 h-3.5 text-accent shrink-0" strokeWidth={1.5} />
              <span>
                {isVietnamese ? "Đang chạy · " : "Running · "}
                <NumberFlow value={passengerCount} className="font-semibold tabular-nums" />{" "}
                {isVietnamese ? "hành khách" : "aboard"}
              </span>
            </span>
          )}

          {isCompleted && (
            <span className="font-mono text-[11px] text-ink-soft uppercase tracking-wider">
              {isVietnamese ? "Đã đến ga" : "Arrived"}
            </span>
          )}
        </div>
      </div>

      {/* Perforated Dashed Divider + Lower Tear-Off Stub */}
      <div
        className={cn(
          "ticket-notched-stub -mt-px relative border border-t-0 rounded-b-sm px-5 py-3.5 flex items-center justify-between gap-2 transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] origin-top-left",
          budget === "full" && "group-hover:translate-x-[6px] group-hover:rotate-[2deg]",
          surfaceStubClass
        )}
      >
        {/* Dashed perforation seam across the divider */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-3 right-3 border-t border-dashed border-ink/40"
        />

        {/* Host + Overlapping Avatars (-8px) + NumberFlow */}
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex items-center -space-x-2 shrink-0">
            {visiblePassengers.map((p) => (
              <Avatar key={p.id} className="w-7 h-7 border border-ink bg-paper">
                {p.avatar ? <AvatarImage src={p.avatar} alt={p.name} /> : null}
                <AvatarFallback className="text-[10px] font-mono bg-paper-deep text-ink font-medium">
                  {getInitials(p.name)}
                </AvatarFallback>
              </Avatar>
            ))}
          </div>
          <div className="min-w-0 text-[11px] leading-tight">
            <div className="font-medium text-ink truncate">{meeting.host.name}</div>
            <div className="font-mono text-[10px] text-ink-soft tabular-nums">
              <NumberFlow value={passengerCount} /> {isVietnamese ? "thành viên" : "members"}
            </div>
          </div>
        </div>

        {/* Copy + Board Train ("Lên tàu ->") */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => onCopyLink(meeting.roomId)}
            aria-label={isVietnamese ? `Sao chép link ${meeting.roomId}` : `Copy link ${meeting.roomId}`}
            title={isVietnamese ? "Sao chép liên kết" : "Copy link"}
            className="editorial-focus w-8 h-8 rounded-sm border border-ink/40 bg-paper hover:bg-paper-deep hover:border-ink text-ink flex items-center justify-center transition-colors cursor-pointer"
          >
            <CopyCheckIcon copied={isCopied} />
          </button>

          <Link
            href={`/meeting/${meeting.roomId}`}
            onClick={(e) => {
              if (onBoardTrain) {
                e.preventDefault();
                onBoardTrain(meeting.roomId, cardRef.current);
              }
            }}
          >
            <Button
              size="sm"
              variant={isLive ? "accent" : isUpcoming ? "outline" : "secondary"}
              className="h-8 px-3 text-xs font-medium gap-1"
            >
              <span>
                {isCompleted
                  ? isVietnamese
                    ? "Xem lại ga"
                    : "Revisit"
                  : isVietnamese
                  ? "Lên tàu"
                  : "Board"}
              </span>
              <ArrowRight
                className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
                strokeWidth={1.5}
              />
            </Button>
          </Link>
        </div>
      </div>
    </motion.article>
  );
}
