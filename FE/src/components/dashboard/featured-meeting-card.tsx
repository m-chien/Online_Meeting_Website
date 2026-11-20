"use client";

import * as React from "react";
import Link from "next/link";
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  Share2,
  PhoneOff,
  Maximize2,
  Radio,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { VoiceWaveBars } from "@/components/ui/brand-icons";
import { Meeting } from "@/types";
import { useLanguage } from "@/lib/i18n";
import { getInitials } from "@/lib/utils";

interface FeaturedMeetingCardProps {
  meeting: Meeting | null;
  onCreateMeeting?: () => void;
}

export function FeaturedMeetingCard({ meeting, onCreateMeeting }: FeaturedMeetingCardProps) {
  const { t, isVietnamese } = useLanguage();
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
      <div className="relative w-full h-[320px] rounded-sm bg-room text-paper border border-ink shadow-hard flex flex-col items-center justify-center p-8 text-center">
        <p className="font-mono text-xs uppercase tracking-wider text-paper/60 mb-2">
          {isVietnamese ? "Trạng thái phòng" : "Room status"}
        </p>
        <h3 className="font-editorial text-2xl font-medium text-paper">
          {isVietnamese ? "Chưa có chuyến họp nào đang chạy" : "No active meeting right now"}
        </h3>
        <p className="text-xs text-paper/70 mt-2 max-w-md leading-relaxed">
          {isVietnamese
            ? "Mở một phòng mới hoặc nhập mã chuyến để bắt đầu kết nối trực tiếp."
            : "Start a new room or join with a code to connect directly."}
        </p>
        {onCreateMeeting && (
          <Button variant="accent" onClick={onCreateMeeting} className="mt-5 text-xs">
            {isVietnamese ? "Mở phòng mới" : "Open new room"}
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
      <div className="relative w-full h-[340px] rounded-sm bg-room text-paper border border-ink shadow-hard flex flex-col items-center justify-center p-6 text-center">
        <div className="w-12 h-12 rounded-sm bg-danger/20 border border-danger/50 flex items-center justify-center mb-4">
          <PhoneOff className="w-5 h-5 text-danger" strokeWidth={1.5} />
        </div>
        <h3 className="font-editorial text-xl font-medium">
          {isVietnamese ? "Bạn đã đóng khung xem trước" : "Preview paused"}
        </h3>
        <p className="font-mono text-xs text-paper/65 mt-1.5 mb-5">
          {meeting.title} · {formatTimer(elapsedSeconds)}
        </p>
        <Button
          onClick={() => setLeftMeeting(false)}
          variant="accent"
          className="text-xs px-5"
        >
          {isVietnamese ? "Mở lại xem trước" : "Resume preview"}
        </Button>
      </div>
    );
  }

  return (
    <div className="relative w-full h-[360px] sm:h-[400px] rounded-sm overflow-hidden bg-room border border-ink shadow-hard flex flex-col justify-between">
      {/* Center Speaker Card */}
      <div className="absolute inset-0 z-0 flex items-center justify-center bg-room-soft">
        <div className="w-24 h-24 rounded-full bg-room border border-paper/25 flex items-center justify-center text-paper font-mono text-2xl font-medium">
          {getInitials(activeSpeaker.name)}
        </div>
      </div>

      {/* Top Bar inside Card */}
      <div className="relative z-10 flex items-center justify-between p-4 sm:p-5">
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-sm bg-accent text-accent-ink border border-ink font-mono text-[11px] uppercase tracking-wider">
            <span className="w-2 h-2 rounded-full bg-moss" />
            <span>{t.liveBadge}</span>
          </div>

          <div className="hidden sm:flex items-center gap-2 px-2.5 py-1 rounded-sm bg-room text-paper font-mono text-xs border border-paper/20">
            <Radio className="w-3.5 h-3.5 text-moss" strokeWidth={1.5} />
            <span className="tabular-nums">{formatTimer(elapsedSeconds)}</span>
          </div>
        </div>

        <Link href={`/meeting/${meeting.roomId}`}>
          <Button variant="accent" size="sm" className="gap-1.5 text-xs">
            <span>{isVietnamese ? "Lên tàu" : "Open Room"}</span>
            <Maximize2 className="w-3.5 h-3.5" strokeWidth={1.5} />
          </Button>
        </Link>
      </div>

      {/* Active Speaker Pill */}
      <div className="relative z-10 px-4 sm:px-5 mb-auto">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-sm bg-room border border-paper/20 text-paper text-xs">
          <VoiceWaveBars barClassName="bg-moss" />
          <span className="font-medium">{activeSpeaker.name}</span>
          <span className="text-paper/65">{isVietnamese ? "đang chủ trì" : "hosting"}</span>
        </div>
      </div>

      {/* Bottom Controls */}
      <div className="relative z-10 p-4 sm:p-5 bg-room/90 border-t border-paper/15 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="text-left w-full sm:w-auto">
          <h2 className="font-editorial text-paper text-lg sm:text-xl font-medium leading-tight">
            {meeting.title}
          </h2>
          <p className="text-paper/65 text-xs mt-1 font-mono uppercase tracking-wider">
            CHUYẾN {meeting.roomId.toUpperCase()} · {meeting.participants.length}{" "}
            {isVietnamese ? "thành viên" : "members"}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsMuted(!isMuted)}
            title={isMuted ? t.micOn : t.micOff}
            className={`w-9 h-9 rounded-sm border flex items-center justify-center transition-colors cursor-pointer ${
              isMuted
                ? "bg-danger border-ink text-accent-ink"
                : "bg-room-soft border-paper/20 text-paper hover:border-paper/45"
            }`}
          >
            {isMuted ? <MicOff className="w-4 h-4" strokeWidth={1.5} /> : <Mic className="w-4 h-4 text-moss" strokeWidth={1.5} />}
          </button>

          <button
            type="button"
            onClick={() => setIsVideoOff(!isVideoOff)}
            title={isVideoOff ? t.cameraOn : t.cameraOff}
            className={`w-9 h-9 rounded-sm border flex items-center justify-center transition-colors cursor-pointer ${
              isVideoOff
                ? "bg-danger border-ink text-accent-ink"
                : "bg-room-soft border-paper/20 text-paper hover:border-paper/45"
            }`}
          >
            {isVideoOff ? <VideoOff className="w-4 h-4" strokeWidth={1.5} /> : <Video className="w-4 h-4" strokeWidth={1.5} />}
          </button>

          <button
            type="button"
            onClick={() => setIsSharing(!isSharing)}
            title={isSharing ? t.stopShare : t.shareScreen}
            className={`w-9 h-9 rounded-sm border flex items-center justify-center transition-colors cursor-pointer ${
              isSharing
                ? "bg-accent border-ink text-accent-ink"
                : "bg-room-soft border-paper/20 text-paper hover:border-paper/45"
            }`}
          >
            <Share2 className="w-4 h-4" strokeWidth={1.5} />
          </button>

          <button
            type="button"
            onClick={() => setLeftMeeting(true)}
            title={t.leaveRoom}
            className="w-9 h-9 rounded-sm bg-danger border border-ink text-accent-ink flex items-center justify-center cursor-pointer"
          >
            <PhoneOff className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>
      </div>
    </div>
  );
}
