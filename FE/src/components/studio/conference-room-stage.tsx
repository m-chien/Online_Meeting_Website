"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import NumberFlow from "@number-flow/react";
import {
  Plus,
  RefreshCw,
  ShieldCheck,
  Video,
  DoorOpen,
  Mic,
  Crown,
  ArrowUpRight,
  Clock,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { VoiceWaveBars } from "@/components/ui/brand-icons";
import { VoiceSpectrum } from "@/components/studio/voice-spectrum";
import { StationMeeting } from "@/lib/station-data";
import { useActiveMeeting } from "@/lib/active-meeting";
import { cn, getInitials, normalizeRoomCode } from "@/lib/utils";

interface ConferenceRoomStageProps {
  spotlight: StationMeeting | null;
  counts: {
    all: number;
    in_progress: number;
    upcoming: number;
    completed: number;
  };
  isVietnamese: boolean;
  isLoading: boolean;
  isDbConnected: boolean;
  dbBadgeLabel?: string;
  onRefresh: () => void;
  onCreateNew: () => void;
}

interface SeatSlot {
  id: string;
  name: string;
  role: "Host" | "Participant" | "Open";
  isSpeaking?: boolean;
}

/**
 * Architectural Meeting Room Floorplan Hero (Pistachio & Clay).
 * Shows real room occupancy around a ceramic conference table with interactive seat joining.
 */
export function ConferenceRoomStage({
  spotlight,
  counts,
  isVietnamese,
  isLoading,
  isDbConnected,
  dbBadgeLabel,
  onRefresh,
  onCreateNew,
}: ConferenceRoomStageProps) {
  const router = useRouter();
  const { activeMeeting, isBlockedFromAction, notifyBlocked } = useActiveMeeting();
  const [hoveredSeat, setHoveredSeat] = React.useState<string | null>(null);
  const [clockLabel, setClockLabel] = React.useState<string>("--:--");

  const handleEnterSpotlight = () => {
    if (!spotlight) {
      onCreateNew();
      return;
    }
    if (spotlight.status === "upcoming") {
      toast.info(
        isVietnamese
          ? `Phòng "${spotlight.title}" sẽ tự động mở lúc ${spotlight.departureHHMM}`
          : `"${spotlight.title}" will open automatically at ${spotlight.departureHHMM}`
      );
      return;
    }
    const isSameActive =
      activeMeeting &&
      normalizeRoomCode(activeMeeting.roomId).toLowerCase() ===
        normalizeRoomCode(spotlight.roomId).toLowerCase();
    if (isSameActive) {
      router.push(
        `/meeting/${encodeURIComponent(spotlight.roomId)}?title=${encodeURIComponent(spotlight.title)}`
      );
      return;
    }
    if (isBlockedFromAction(spotlight.roomId)) {
      notifyBlocked(isVietnamese);
      return;
    }
    router.push(`/join?room=${encodeURIComponent(spotlight.roomId)}`);
  };

  React.useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      setClockLabel(
        `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`
      );
    };
    updateClock();
    const timer = window.setInterval(updateClock, 30_000);
    return () => window.clearInterval(timer);
  }, []);

  const hasLive = counts.in_progress > 0;
  const isSpotlightLive = spotlight?.status === "in_progress";

  // Build 6 architectural seats around the conference table from real spotlight participants
  const seats: SeatSlot[] = React.useMemo(() => {
    const real = spotlight?.participants || [];
    const filled: SeatSlot[] = real.slice(0, 5).map((p, idx) => ({
      id: p.id || `seat-${idx}`,
      name: p.name,
      role: p.role === "Host" || idx === 0 ? "Host" : "Participant",
      isSpeaking: isSpotlightLive && idx === 0,
    }));

    while (filled.length < 6) {
      filled.push({
        id: `open-${filled.length}`,
        name: isVietnamese ? "Ghế trống · Bấm để vào" : "Open seat · Click to join",
        role: "Open",
      });
    }
    return filled;
  }, [spotlight, isSpotlightLive, isVietnamese]);

  const occupiedCount = seats.filter((s) => s.role !== "Open").length;
  const activeSeatInfo =
    seats.find((s) => s.id === hoveredSeat) ||
    seats.find((s) => s.role === "Host") ||
    null;

  const renderSeat = (seat: SeatSlot, positionClass = "") => {
    const isOpen = seat.role === "Open";
    const isHost = seat.role === "Host";

    if (isOpen) {
      const openButton = (
        <motion.div
          whileHover={{ scale: 1.08 }}
          whileTap={{ scale: 0.96 }}
          onMouseEnter={() => setHoveredSeat(seat.id)}
          onMouseLeave={() => setHoveredSeat(null)}
          className={cn(
            "w-10 h-10 rounded-full border border-dashed border-ink-soft/45 bg-paper/70 hover:bg-accent-soft hover:border-accent text-ink-soft hover:text-accent flex items-center justify-center transition-colors cursor-pointer",
            positionClass
          )}
          title={seat.name}
        >
          <Plus className="w-4 h-4" />
        </motion.div>
      );

      if (spotlight) {
        return (
          <button
            key={seat.id}
            type="button"
            onClick={handleEnterSpotlight}
            aria-label={isVietnamese ? "Tham gia ghế trống" : "Join open seat"}
          >
            {openButton}
          </button>
        );
      }

      return (
        <button
          key={seat.id}
          type="button"
          onClick={onCreateNew}
          aria-label={isVietnamese ? "Mở phòng họp mới" : "Create new room"}
        >
          {openButton}
        </button>
      );
    }

    return (
      <motion.div
        key={seat.id}
        whileHover={{ y: -2, scale: 1.06 }}
        transition={{ type: "spring", stiffness: 300, damping: 24 }}
        onMouseEnter={() => setHoveredSeat(seat.id)}
        onMouseLeave={() => setHoveredSeat(null)}
        title={`${seat.name}${isHost ? (isVietnamese ? " (Chủ phòng)" : " (Host)") : ""}`}
        className={cn(
          "relative w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold select-none cursor-default border-2",
          isHost
            ? isSpotlightLive
              ? "bg-coral text-coral-ink border-paper animate-seat-pulse"
              : "bg-accent text-accent-ink border-paper"
            : "bg-paper text-ink border-line",
          positionClass
        )}
      >
        <span>{getInitials(seat.name)}</span>
        {isHost && (
          <span className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-paper border border-line flex items-center justify-center">
            <Crown className="w-2.5 h-2.5 text-brass" />
          </span>
        )}
      </motion.div>
    );
  };

  return (
    <section className="relative rounded-2xl studio-stage text-ink overflow-hidden p-6 sm:p-8">
      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* LEFT (7 cols): Room Overview, Spotlight Call & Actions */}
        <div className="lg:col-span-7 space-y-5">
          {/* Status Pills */}
          <div className="flex items-center gap-2.5 flex-wrap">
            {hasLive ? (
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-coral-soft border border-coral/30 text-xs font-semibold text-[#A34B42] dark:text-[#E59990]">
                <span className="w-2 h-2 rounded-full bg-coral tally-live animate-led-breathe" />
                <span>
                  {isVietnamese
                    ? `Đang diễn ra · ${counts.in_progress} phòng họp`
                    : `Live now · ${counts.in_progress} active room${counts.in_progress > 1 ? "s" : ""}`}
                </span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-accent-soft border border-accent/25 text-xs font-semibold text-accent">
                <span className="w-2 h-2 rounded-full bg-moss tally-ready" />
                <span>
                  {isVietnamese ? "Phòng họp sẵn sàng" : "Meeting studio ready"}
                </span>
              </span>
            )}

            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-paper-deep border border-line font-mono text-[11px] font-semibold text-ink-soft">
              <ShieldCheck className="w-3.5 h-3.5 text-accent" />
              <span>WebRTC · DTLS</span>
            </span>

            {process.env.NODE_ENV === "development" && isDbConnected && dbBadgeLabel && (
              <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-paper-deep border border-line text-[11px] text-ink-soft">
                {dbBadgeLabel} ({counts.all})
              </span>
            )}
          </div>

          {/* Headline */}
          <div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-ink leading-[1.12]">
              {isVietnamese ? "Không gian phòng họp trực tuyến" : "Online Meeting Studio"}
            </h1>
            <p className="text-sm text-ink-soft mt-1.5 max-w-xl leading-relaxed">
              {isVietnamese
                ? "Theo dõi trạng thái từng phòng họp qua sơ đồ bàn, thước giờ trong ngày và biển cửa phòng — chọn ghế trống hoặc mở phòng mới ngay."
                : "Monitor active rooms via the interactive conference table, live day timeline, and doorplate occupancy signs."}
            </p>
          </div>

          {/* Featured Active / Next Room Strip */}
          {spotlight && (
            <div className="rounded-2xl bg-paper-deep/75 border border-line p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="min-w-0 space-y-1">
                <div className="flex items-center gap-2 text-[11px] font-mono">
                  <span
                    className={cn(
                      "font-semibold",
                      isSpotlightLive ? "text-[#A34B42] dark:text-[#E59990]" : "text-accent"
                    )}
                  >
                    {isSpotlightLive
                      ? isVietnamese
                        ? "PHÒNG ĐANG HỌP"
                        : "IN SESSION"
                      : isVietnamese
                      ? "PHÒNG SẮP MỞ"
                      : "UP NEXT"}
                  </span>
                  <span className="text-ink-soft/45">•</span>
                  <span className="text-ink-soft">{spotlight.roomId}</span>
                </div>
                <p className="text-base font-bold text-ink truncate">{spotlight.title}</p>
                <p className="text-xs text-ink-soft">
                  {spotlight.host.name} · {spotlight.departureHHMM} · {spotlight.participants.length}{" "}
                  {isVietnamese ? "thành viên" : "participants"}
                </p>
              </div>

              <Button
                type="button"
                onClick={handleEnterSpotlight}
                variant={isSpotlightLive ? "live" : "outline"}
                size="default"
                className="w-full sm:w-auto px-5 gap-2 shrink-0"
              >
                {isSpotlightLive ? <DoorOpen className="w-4 h-4" /> : <Clock className="w-4 h-4 text-accent" />}
                <span>
                  {isSpotlightLive
                    ? isVietnamese
                      ? "Vào phòng ngay"
                      : "Enter live room"
                    : isVietnamese
                    ? `Tự mở lúc ${spotlight.departureHHMM}`
                    : `Opens at ${spotlight.departureHHMM}`}
                </span>
              </Button>
            </div>
          )}

          {/* Primary Actions + Live Voice Spectrum */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
            <div className="flex items-center gap-2.5">
              <Button
                variant="accent"
                size="default"
                onClick={onCreateNew}
                className="gap-2 px-5 h-11"
              >
                <Plus className="w-4 h-4" strokeWidth={2.25} />
                <span>{isVietnamese ? "Mở phòng mới" : "New meeting"}</span>
              </Button>

              <Button
                variant="outline"
                size="default"
                onClick={onRefresh}
                disabled={isLoading}
                className="gap-2 h-11"
              >
                <RefreshCw className={cn("w-4 h-4 text-ink-soft", isLoading && "animate-spin")} />
                <span className="hidden sm:inline">{isVietnamese ? "Làm mới" : "Refresh"}</span>
              </Button>
            </div>

            <div className="flex-1 min-w-[200px]">
              <VoiceSpectrum active={hasLive} bands={16} heightClass="h-11" />
            </div>
          </div>

          {/* 3 Ceramic Telemetry Counters */}
          <div className="grid grid-cols-3 gap-3 pt-1 max-w-md">
            <div className="rounded-xl bg-coral-soft/75 border border-coral/25 px-3.5 py-2.5">
              <span className="text-[11px] font-semibold text-[#A34B42] dark:text-[#E59990] block">
                {isVietnamese ? "Đang họp" : "In session"}
              </span>
              <span className="text-xl font-bold font-mono text-ink tabular-nums">
                <NumberFlow value={counts.in_progress} />
              </span>
            </div>
            <div className="rounded-xl bg-accent-soft/75 border border-accent/25 px-3.5 py-2.5">
              <span className="text-[11px] font-semibold text-accent block">
                {isVietnamese ? "Sắp tới" : "Scheduled"}
              </span>
              <span className="text-xl font-bold font-mono text-ink tabular-nums">
                <NumberFlow value={counts.upcoming} />
              </span>
            </div>
            <div className="rounded-xl bg-paper-deep/80 border border-line px-3.5 py-2.5">
              <span className="text-[11px] font-semibold text-ink-soft block">
                {isVietnamese ? "Tổng số phòng" : "All rooms"}
              </span>
              <span className="text-xl font-bold font-mono text-ink tabular-nums">
                <NumberFlow value={counts.all} />
              </span>
            </div>
          </div>
        </div>

        {/* RIGHT (5 cols): Interactive Architectural Conference Table Floorplan */}
        <div className="lg:col-span-5 flex flex-col items-center justify-center">
          <div className="relative w-full max-w-[360px] rounded-2xl bg-paper-deep/85 border border-line p-5 overflow-hidden">
            <div className="studio-grid-overlay absolute inset-0 opacity-65 pointer-events-none" />

            {/* Blueprint Header */}
            <div className="relative z-10 flex items-center justify-between text-[10px] font-mono text-ink-soft mb-4">
              <span className="tracking-wider font-semibold flex items-center gap-1.5">
                <Video className="w-3.5 h-3.5 text-accent" />
                <span>{isVietnamese ? "SƠ ĐỒ BÀN HỌP · PHÒNG 01" : "FLOORPLAN · ROOM 01"}</span>
              </span>
              <span className="px-2 py-0.5 rounded-md bg-paper border border-line font-semibold text-ink tabular-nums">
                {clockLabel}
              </span>
            </div>

            {/* 6-Seat Conference Table Layout */}
            <div className="relative z-10 py-2 flex flex-col items-center gap-3">
              {/* Top 2 Seats */}
              <div className="flex items-center justify-center gap-10">
                {renderSeat(seats[1])}
                {renderSeat(seats[2])}
              </div>

              {/* Middle Row: Head Seat + Ceramic Conference Table + Open Join Seat */}
              <div className="flex items-center justify-center gap-3 w-full">
                {renderSeat(seats[0])}

                <div className="flex-1 max-w-[196px] h-24 rounded-2xl room-table-surface px-3.5 py-2.5 flex flex-col items-center justify-center text-center relative">
                  <div className="flex items-center gap-1.5">
                    {isSpotlightLive ? (
                      <>
                        <span className="w-2 h-2 rounded-full bg-coral tally-live animate-led-breathe" />
                        <VoiceWaveBars className="h-3" barClassName="bg-coral" />
                      </>
                    ) : (
                      <Mic className="w-3.5 h-3.5 text-accent" />
                    )}
                  </div>
                  <p className="font-mono text-xs font-bold text-ink mt-1.5 tracking-tight truncate max-w-full">
                    {spotlight ? spotlight.roomId : "MEETSPACE"}
                  </p>
                  <p className="text-[10px] text-ink-soft mt-0.5 truncate max-w-full">
                    {spotlight
                      ? isSpotlightLive
                        ? isVietnamese
                          ? "Đang thảo luận"
                          : "Live discussion"
                        : isVietnamese
                        ? `Bắt đầu ${spotlight.departureHHMM}`
                        : `Starts ${spotlight.departureHHMM}`
                      : isVietnamese
                      ? "Bàn họp sẵn sàng"
                      : "Table available"}
                  </p>
                </div>

                {renderSeat(seats[3])}
              </div>

              {/* Bottom 2 Seats */}
              <div className="flex items-center justify-center gap-10">
                {renderSeat(seats[4])}
                {renderSeat(seats[5])}
              </div>
            </div>

            {/* Bottom Architectural Readout & Quick Seat Join */}
            <div className="relative z-10 mt-4 pt-3 border-t border-line flex items-center justify-between gap-2 text-xs">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-ink truncate">
                  {activeSeatInfo
                    ? activeSeatInfo.name
                    : isVietnamese
                    ? "Bấm dấu + để ngồi vào bàn"
                    : "Click + to take a seat"}
                </p>
                <p className="font-mono text-[10px] text-ink-soft">
                  {occupiedCount}/6 {isVietnamese ? "vị trí đang có mặt" : "seats occupied"}
                </p>
              </div>

              {spotlight ? (
                <button
                  type="button"
                  onClick={handleEnterSpotlight}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-paper hover:bg-accent-soft border border-line text-[11px] font-semibold text-accent transition-colors shrink-0 cursor-pointer"
                >
                  <span>
                    {isSpotlightLive
                      ? isVietnamese
                        ? "Vào bàn"
                        : "Take seat"
                      : isVietnamese
                      ? `Mở ${spotlight.departureHHMM}`
                      : `Opens ${spotlight.departureHHMM}`}
                  </span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onCreateNew}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-paper hover:bg-accent-soft border border-line text-[11px] font-semibold text-accent transition-colors shrink-0 cursor-pointer"
                >
                  <span>{isVietnamese ? "Mở phòng" : "Open room"}</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
