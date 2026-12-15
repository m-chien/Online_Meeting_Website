"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { motion, useMotionValue, useSpring } from "motion/react";
import NumberFlow from "@number-flow/react";
import { Copy, Check, Clock, Users, Video, Lock } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { VoiceWaveBars } from "@/components/ui/brand-icons";
import { StationMeeting } from "@/lib/station-data";
import { useMotionBudget } from "@/lib/motion";
import { useActiveMeeting } from "@/lib/active-meeting";
import { cn, getInitials, normalizeRoomCode } from "@/lib/utils";

interface RoomDoorplateCardProps {
  meeting: StationMeeting;
  roomIndex: number;
  isVietnamese: boolean;
  isCopied: boolean;
  isHighlighted?: boolean;
  onHoverChange?: (hovered: boolean) => void;
  onCopyLink: (roomId: string) => void;
}

// Pistachio & Clay Ceramic Doorplate Finishes
const DOORPLATE_STYLES = {
  in_progress: {
    plaqueBg: "bg-[#F2DFDD] dark:bg-[#342422]",
    railBg: "bg-coral",
    accentText: "text-[#A34B42] dark:text-[#E59990]",
    pillBorder: "border-coral/35",
    sliderThumb: "bg-coral",
  },
  upcoming: {
    plaqueBg: "bg-[#E0ECE7] dark:bg-[#21312C]",
    railBg: "bg-accent",
    accentText: "text-accent",
    pillBorder: "border-accent/30",
    sliderThumb: "bg-accent",
  },
  completed: {
    plaqueBg: "bg-[#EAE2D7] dark:bg-[#2E2723]",
    railBg: "bg-brass",
    accentText: "text-ink-soft",
    pillBorder: "border-line",
    sliderThumb: "bg-brass",
  },
};

/**
 * Architectural Meeting Room Doorplate Card.
 * Features a physical sliding occupancy indicator (IN SESSION / SCHEDULED / ENDED),
 * subtle 3D spring tilt, and live seat presence preview.
 */
export function RoomDoorplateCard({
  meeting,
  roomIndex,
  isVietnamese,
  isCopied,
  isHighlighted = false,
  onHoverChange,
  onCopyLink,
}: RoomDoorplateCardProps) {
  const router = useRouter();
  const budget = useMotionBudget();
  const { activeMeeting, isBlockedFromAction, notifyBlocked } = useActiveMeeting();
  const [hovered, setHovered] = React.useState(false);

  const isCurrentActiveRoom = Boolean(
    activeMeeting &&
      normalizeRoomCode(activeMeeting.roomId).toLowerCase() ===
        normalizeRoomCode(meeting.roomId).toLowerCase()
  );

  const rawRx = useMotionValue(0);
  const rawRy = useMotionValue(0);
  const rotateX = useSpring(rawRx, { stiffness: 260, damping: 28 });
  const rotateY = useSpring(rawRy, { stiffness: 260, damping: 28 });

  const isLive = meeting.status === "in_progress";
  const isUpcoming = meeting.status === "upcoming";
  const style = DOORPLATE_STYLES[meeting.status];

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (budget !== "full") return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    rawRx.set((0.5 - py) * 4.5);
    rawRy.set((px - 0.5) * 4.5);
  };

  const handlePointerEnter = () => {
    setHovered(true);
    onHoverChange?.(true);
  };

  const handlePointerLeave = () => {
    setHovered(false);
    onHoverChange?.(false);
    rawRx.set(0);
    rawRy.set(0);
  };

  const roomNumber = String(roomIndex + 1).padStart(2, "0");

  return (
    <motion.article
      id={`room-card-${meeting.id}`}
      data-flip-id={`room-${meeting.id}`}
      onPointerEnter={handlePointerEnter}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={
        budget === "full"
          ? { rotateX, rotateY, transformPerspective: 900 }
          : undefined
      }
      className="relative group scroll-mt-24"
    >
      <div
        className={cn(
          "studio-card rounded-2xl overflow-hidden flex flex-col justify-between h-full transition-all duration-200 hover:shadow-[0_16px_32px_-16px_rgba(46,98,84,0.2)]",
          isHighlighted &&
            (isLive
              ? "ring-2 ring-coral border-coral"
              : "ring-2 ring-accent border-accent")
        )}
      >
        {/* TOP: Ceramic Architectural Room Doorplate */}
        <div
          className={cn(
            "relative h-40 px-5 pt-4 pb-4 overflow-hidden flex flex-col justify-between text-ink border-b border-line/75",
            style.plaqueBg
          )}
        >
          {/* Left Architectural Accent Spine */}
          <span className={cn("absolute left-0 top-0 bottom-0 w-1.5", style.railBg)} />

          {/* Architectural Corner Hairline Frame */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-3.5 bottom-3.5 w-16 h-16 border-r border-b border-ink/[0.08] rounded-br-xl"
          />

          {/* Top Row: Room Code + Tactile Sliding Door Occupancy Sign */}
          <div className="relative z-10 flex items-center justify-between gap-2">
            <span
              className={cn(
                "font-mono text-[10px] font-bold tracking-wider uppercase",
                style.accentText
              )}
            >
              {isVietnamese ? `PHÒNG ${roomNumber}` : `ROOM ${roomNumber}`} · {meeting.roomId}
            </span>

            {/* Physical Door Sign Slider */}
            <div
              className={cn(
                "inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-paper/92 border text-[10.5px] font-semibold",
                style.pillBorder
              )}
            >
              <span className="relative w-6 h-3.5 rounded-full bg-paper-deep border border-line/80 flex items-center px-0.5 shrink-0">
                <motion.span
                  animate={{
                    x: isLive ? (hovered ? 10 : 8) : isUpcoming ? (hovered ? 2 : 0) : 4,
                  }}
                  transition={{ type: "spring", stiffness: 320, damping: 24 }}
                  className={cn(
                    "w-2.5 h-2.5 rounded-full block",
                    style.sliderThumb,
                    isLive && "animate-led-breathe"
                  )}
                />
              </span>
              <span className={style.accentText}>
                {isLive
                  ? isVietnamese
                    ? "Đang họp"
                    : "In session"
                  : isUpcoming
                  ? isVietnamese
                    ? "Sắp họp"
                    : "Scheduled"
                  : isVietnamese
                  ? "Đã đóng"
                  : "Ended"}
              </span>
            </div>
          </div>

          {/* Room Title + Mini Presence Seats Preview */}
          <div className="relative z-10 flex items-end justify-between gap-3">
            <h2 className="text-base font-extrabold text-ink leading-snug line-clamp-2 flex-1">
              {meeting.title}
            </h2>

            {/* Mini Room Presence Avatars gliding in subtly on hover */}
            <motion.div
              animate={{ x: hovered ? 0 : 4 }}
              transition={{ type: "spring", stiffness: 260, damping: 26 }}
              className="flex items-center gap-1.5 shrink-0"
            >
              {isLive && (
                <VoiceWaveBars className="h-3" barClassName="bg-coral" />
              )}
              <div className="flex -space-x-2">
                {meeting.participants.slice(0, 3).map((p, i) => (
                  <span
                    key={p.id || i}
                    title={p.name}
                    className={cn(
                      "w-6 h-6 rounded-full border-2 border-paper flex items-center justify-center text-[9px] font-bold",
                      i === 0
                        ? isLive
                          ? "bg-coral text-coral-ink"
                          : "bg-accent text-accent-ink"
                        : "bg-paper text-ink"
                    )}
                  >
                    {getInitials(p.name)}
                  </span>
                ))}
              </div>
            </motion.div>
          </div>
        </div>

        {/* BOTTOM: Meeting Agenda Notes & Controls */}
        <div className="p-4 sm:p-5 bg-paper flex-1 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            {meeting.description && (
              <p className="text-xs text-ink-soft line-clamp-2 leading-relaxed">
                {meeting.description}
              </p>
            )}

            <div className="flex items-center justify-between gap-2 text-xs text-ink-soft">
              <div className="flex items-center gap-3.5">
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px]">
                  <Clock className="w-3.5 h-3.5 text-ink-soft" />
                  <span className="font-semibold text-ink tabular-nums">
                    {meeting.departureHHMM}
                    {meeting.endHHMM ? ` – ${meeting.endHHMM}` : ""}
                  </span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-accent" />
                  <span className="font-semibold text-ink tabular-nums">
                    <NumberFlow value={meeting.participantCount ?? meeting.participants.length} />
                  </span>
                </span>
              </div>

              <button
                type="button"
                onClick={() => onCopyLink(meeting.roomId)}
                title={isVietnamese ? "Sao chép liên kết phòng" : "Copy room link"}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-paper-deep hover:bg-accent-soft text-[11px] font-mono font-medium text-ink-soft hover:text-accent transition-colors cursor-pointer"
              >
                {isCopied ? (
                  <>
                    <Check className="w-3 h-3 text-moss" />
                    <span className="text-moss">
                      {isVietnamese ? "Đã chép" : "Copied"}
                    </span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" />
                    <span>{isVietnamese ? "Chép link" : "Copy"}</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="pt-3.5 border-t border-line flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <Avatar className="w-7 h-7 border border-line shrink-0">
                {meeting.host.avatar ? (
                  <AvatarImage src={meeting.host.avatar} alt={meeting.host.name} />
                ) : null}
                <AvatarFallback className="text-[10px] font-bold bg-accent-soft text-accent">
                  {getInitials(meeting.host.name)}
                </AvatarFallback>
              </Avatar>
              <span className="text-xs font-semibold text-ink-soft truncate">
                {meeting.host.name}
              </span>
            </div>

            {isUpcoming ? (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() =>
                  toast.info(
                    isVietnamese
                      ? `Phòng "${meeting.title}" chưa tới giờ mở`
                      : `"${meeting.title}" has not opened yet`,
                    {
                      description: isVietnamese
                        ? `Hệ thống sẽ tự động mở phòng vào lúc ${meeting.departureHHMM}${
                            meeting.endHHMM ? ` và tự đóng lúc ${meeting.endHHMM}` : ""
                          }.`
                        : `This room will open automatically at ${meeting.departureHHMM}${
                            meeting.endHHMM ? ` and close at ${meeting.endHHMM}` : ""
                          }.`,
                    }
                  )
                }
                className="h-8 px-3 text-xs gap-1.5 shrink-0 text-ink-soft"
              >
                <Clock className="w-3.5 h-3.5 text-accent" />
                <span>
                  {isVietnamese ? `Mở lúc ${meeting.departureHHMM}` : `Opens ${meeting.departureHHMM}`}
                </span>
              </Button>
            ) : isCurrentActiveRoom ? (
              <Button
                type="button"
                size="sm"
                variant="live"
                onClick={() =>
                  router.push(
                    `/meeting/${encodeURIComponent(meeting.roomId)}?title=${encodeURIComponent(
                      meeting.title
                    )}`
                  )
                }
                className="h-8 px-3.5 text-xs gap-1.5 shrink-0"
              >
                <Video className="w-3.5 h-3.5" />
                <span>{isVietnamese ? "Quay lại phòng" : "Return"}</span>
              </Button>
            ) : (
              <Button
                type="button"
                size="sm"
                variant={isBlockedFromAction(meeting.roomId) ? "outline" : isLive ? "live" : "outline"}
                onClick={() => {
                  if (isBlockedFromAction(meeting.roomId)) {
                    notifyBlocked(isVietnamese);
                    return;
                  }
                  router.push(`/join?room=${encodeURIComponent(meeting.roomId)}`);
                }}
                className="h-8 px-3.5 text-xs gap-1.5 shrink-0"
              >
                {isBlockedFromAction(meeting.roomId) ? (
                  <Lock className="w-3.5 h-3.5 text-ink-soft" />
                ) : (
                  <Video className="w-3.5 h-3.5" />
                )}
                <span>
                  {isLive
                    ? isVietnamese
                      ? "Vào phòng"
                      : "Join live"
                    : isVietnamese
                    ? "Đã đóng"
                    : "Closed"}
                </span>
              </Button>
            )}
          </div>
        </div>
      </div>
    </motion.article>
  );
}
