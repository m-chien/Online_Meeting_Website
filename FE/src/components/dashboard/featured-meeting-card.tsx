"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  Share2,
  PhoneOff,
  Maximize2,
  Radio,
  Clock,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { VoiceWaveBars } from "@/components/ui/brand-icons";
import { Meeting } from "@/types";
import { useLanguage } from "@/lib/i18n";
import { useActiveMeeting } from "@/lib/active-meeting";
import { getInitials } from "@/lib/utils";

interface FeaturedMeetingCardProps {
  meeting: Meeting | null;
  onCreateMeeting?: () => void;
}

export function FeaturedMeetingCard({ meeting, onCreateMeeting }: FeaturedMeetingCardProps) {
  const router = useRouter();
  const { t, isVietnamese } = useLanguage();
  const { isBlockedFromAction, notifyBlocked } = useActiveMeeting();
  const [isMuted, setIsMuted] = React.useState(false);
  const [isVideoOff, setIsVideoOff] = React.useState(false);
  const [isSharing, setIsSharing] = React.useState(false);
  const [leftMeeting, setLeftMeeting] = React.useState(false);
  const [elapsedSeconds, setElapsedSeconds] = React.useState(0);

  React.useEffect(() => {
    if (!meeting || leftMeeting) return;
    const interval = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [leftMeeting, meeting]);

  const formatTimer = (totalSecs: number) => {
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  if (!meeting) {
    return (
      <div className="relative w-full h-[300px] rounded-2xl studio-stage text-ink flex flex-col items-center justify-center p-8 text-center overflow-hidden">
        <div className="w-14 h-14 rounded-2xl bg-accent-soft text-accent flex items-center justify-center mb-4">
          <Video className="w-6 h-6" />
        </div>
        <h3 className="text-lg font-bold text-ink">
          {isVietnamese ? "Chưa có cuộc họp nào đang diễn ra" : "No active meeting right now"}
        </h3>
        <p className="text-xs text-ink-soft mt-1.5 max-w-md leading-relaxed">
          {isVietnamese
            ? "Mở một phòng họp mới hoặc tham gia bằng mã phòng để bắt đầu phiên phát trực tiếp."
            : "Start a new meeting or join with a room code to go on air."}
        </p>
        {onCreateMeeting && (
          <Button variant="accent" onClick={onCreateMeeting} className="mt-5 text-xs">
            {isVietnamese ? "Tạo cuộc họp mới" : "Create new meeting"}
          </Button>
        )}
      </div>
    );
  }

  const activeSpeaker =
    meeting.participants.find((p) => p.isSpeaking) ||
    meeting.participants[0] || {
      id: "host",
      name: meeting.host.name,
      email: meeting.host.email,
      avatar: meeting.host.avatar,
      role: "Host" as const,
      isMuted: false,
      isCameraOff: false,
    };

  if (leftMeeting) {
    return (
      <div className="relative w-full h-[320px] rounded-2xl studio-stage text-ink flex flex-col items-center justify-center p-6 text-center overflow-hidden">
        <div className="w-12 h-12 rounded-full bg-coral-soft flex items-center justify-center mb-4">
          <PhoneOff className="w-5 h-5 text-coral" />
        </div>
        <h3 className="text-base font-bold text-ink">
          {isVietnamese ? "Đã tạm dừng xem trước" : "Preview paused"}
        </h3>
        <p className="text-xs text-ink-soft mt-1 mb-5">
          {meeting.title} · <span className="font-mono tabular-nums">{formatTimer(elapsedSeconds)}</span>
        </p>
        <Button onClick={() => setLeftMeeting(false)} variant="accent" size="sm">
          {isVietnamese ? "Mở lại xem trước" : "Resume preview"}
        </Button>
      </div>
    );
  }

  return (
    <div className="relative w-full h-[360px] sm:h-[385px] rounded-2xl overflow-hidden studio-stage flex flex-col justify-between text-ink">
      <div className="studio-blueprint-grid absolute inset-0 pointer-events-none opacity-75" />

      {/* Center Architectural Conference Table & Active Speaker Presence */}
      <div className="absolute inset-0 z-0 flex items-center justify-center pointer-events-none">
        <div className="relative w-56 h-32 rounded-[32px] room-table-surface flex flex-col items-center justify-center gap-2">
          <div className="w-16 h-16 rounded-full bg-coral border-2 border-paper animate-seat-pulse flex items-center justify-center text-coral-ink text-lg font-extrabold shadow-sm">
            {getInitials(activeSpeaker.name)}
          </div>
          <span className="font-mono text-[10px] font-semibold text-ink-soft uppercase tracking-wider">
            {meeting.roomId}
          </span>
        </div>
      </div>

      {/* Top Bar */}
      <div className="relative z-10 flex items-center justify-between p-4 sm:p-5">
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-coral-soft border border-coral/30 text-xs font-semibold text-[#A34B42] dark:text-[#E59990]">
            <span className="w-2 h-2 rounded-full bg-coral tally-live animate-led-breathe" />
            <span>{t.liveBadge}</span>
          </div>

          <div className="hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-full bg-paper-deep border border-line font-mono text-xs text-ink-soft">
            <Radio className="w-3.5 h-3.5 text-moss" />
            <span className="tabular-nums">{formatTimer(elapsedSeconds)}</span>
          </div>
        </div>

        {meeting.status === "upcoming" ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              toast.info(
                isVietnamese
                  ? `Phòng "${meeting.title}" chưa tới giờ mở.`
                  : `"${meeting.title}" hasn't started yet.`
              )
            }
            className="gap-1.5 text-xs"
          >
            <Clock className="w-3.5 h-3.5 text-accent" />
            <span>{isVietnamese ? "Chưa tới giờ mở" : "Not open yet"}</span>
          </Button>
        ) : (
          <Button
            type="button"
            variant="live"
            size="sm"
            onClick={() => {
              if (isBlockedFromAction(meeting.roomId)) {
                notifyBlocked(isVietnamese);
                return;
              }
              router.push(`/meeting/${encodeURIComponent(meeting.roomId)}`);
            }}
            className="gap-1.5 text-xs"
          >
            <span>{isVietnamese ? "Vào phòng ngay" : "Open room"}</span>
            <Maximize2 className="w-3.5 h-3.5" />
          </Button>
        )}
      </div>

      {/* Active Speaker Pill */}
      <div className="relative z-10 px-4 sm:px-5 mb-auto">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-paper/90 border border-line text-ink text-xs shadow-xs">
          <VoiceWaveBars barClassName="bg-moss" />
          <span className="font-semibold">{activeSpeaker.name}</span>
          <span className="text-ink-soft">{isVietnamese ? "đang chủ trì" : "hosting"}</span>
        </div>
      </div>

      {/* Bottom Deck Bar */}
      <div className="relative z-10 p-4 sm:p-5 bg-paper-deep/85 backdrop-blur-sm border-t border-line flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="text-left w-full sm:w-auto min-w-0">
          <h2 className="text-ink text-base sm:text-lg font-bold leading-tight truncate">
            {meeting.title}
          </h2>
          <p className="text-ink-soft text-xs mt-0.5 flex items-center gap-2">
            <span className="font-mono text-accent font-semibold">{meeting.roomId}</span>
            <span>·</span>
            <span>
              {meeting.participants.length} {isVietnamese ? "thành viên" : "members"}
            </span>
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsMuted(!isMuted)}
            title={isMuted ? t.micOn : t.micOff}
            className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer border ${
              isMuted
                ? "studio-btn-live text-white border-transparent"
                : "bg-paper border-line text-ink hover:bg-paper-deep"
            }`}
          >
            {isMuted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => setIsVideoOff(!isVideoOff)}
            title={isVideoOff ? t.cameraOn : t.cameraOff}
            className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer border ${
              isVideoOff
                ? "studio-btn-live text-white border-transparent"
                : "bg-paper border-line text-ink hover:bg-paper-deep"
            }`}
          >
            {isVideoOff ? <VideoOff className="w-4 h-4" /> : <Video className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => setIsSharing(!isSharing)}
            title={isSharing ? t.stopShare : t.shareScreen}
            className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer border ${
              isSharing
                ? "studio-btn-primary text-white border-transparent"
                : "bg-paper border-line text-ink hover:bg-paper-deep"
            }`}
          >
            <Share2 className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setLeftMeeting(true)}
            title={t.leaveRoom}
            className="w-9 h-9 rounded-full studio-btn-live text-white flex items-center justify-center cursor-pointer"
          >
            <PhoneOff className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
