"use client";

import * as React from "react";
import Link from "next/link";
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  Share2,
  MoreHorizontal,
  PhoneOff,
  Maximize2,
  Radio,
  Volume2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Meeting } from "@/types";
import { useLanguage } from "@/lib/i18n";

interface FeaturedMeetingCardProps {
  meeting: Meeting;
}

export function FeaturedMeetingCard({ meeting }: FeaturedMeetingCardProps) {
  const { t, isVietnamese } = useLanguage();
  const [isMuted, setIsMuted] = React.useState(false);
  const [isVideoOff, setIsVideoOff] = React.useState(false);
  const [isSharing, setIsSharing] = React.useState(false);
  const [leftMeeting, setLeftMeeting] = React.useState(false);
  const [elapsedSeconds, setElapsedSeconds] = React.useState(45 * 60 + 18); // 45m 18s initial

  // Timer simulation
  React.useEffect(() => {
    if (leftMeeting) return;
    const interval = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [leftMeeting]);

  const formatTimer = (totalSecs: number) => {
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const activeSpeaker = meeting.participants.find((p) => p.isSpeaking) || meeting.participants[0];

  if (leftMeeting) {
    return (
      <div className="relative w-full h-[400px] md:h-[460px] rounded-2xl bg-[#1B2737] flex flex-col items-center justify-center text-white p-6 shadow-md border border-[#E5E9EE]">
        <div className="w-14 h-14 rounded-full bg-white/10 flex items-center justify-center mb-3">
          <PhoneOff className="w-6 h-6 text-[#D77F7F]" />
        </div>
        <h3 className="text-lg font-semibold">You have left the meeting</h3>
        <p className="text-xs text-white/60 mt-1 mb-5">
          {meeting.title} • Duration: {formatTimer(elapsedSeconds)}
        </p>
        <Button
          onClick={() => setLeftMeeting(false)}
          className="bg-[#D4A477] text-white hover:bg-[#C59363] text-xs font-semibold px-5"
        >
          Rejoin Meeting
        </Button>
      </div>
    );
  }

  return (
    <div className="relative w-full h-[380px] sm:h-[420px] md:h-[460px] rounded-2xl overflow-hidden bg-[#1B2737] shadow-sm border border-[#293B52]/40 group flex flex-col justify-between">
      {/* Background Main Participant Video Simulation */}
      <div className="absolute inset-0 z-0">
        <img
          src={activeSpeaker.avatar || "https://images.unsplash.com/photo-1580489944761-15a19d654956?w=1200&auto=format&fit=crop&q=80"}
          alt={activeSpeaker.name}
          className="w-full h-full object-cover object-center filter brightness-[0.92] contrast-[1.02]"
        />
        {/* Soft dark vignette gradient to ensure controls and metadata remain crisp */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#1B2737]/90 via-transparent to-[#1B2737]/60" />
      </div>

      {/* Top Bar inside Video Card */}
      <div className="relative z-10 flex items-center justify-between p-4 sm:p-5">
        <div className="flex items-center gap-2">
          {/* Live indicator badge */}
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#D77F7F]/90 text-white text-xs font-semibold backdrop-blur-md shadow-xs">
            <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
            <span>{t.liveBadge}</span>
          </div>

          <div className="hidden sm:flex items-center gap-2 px-3 py-1 rounded-full bg-black/40 text-white/90 text-xs backdrop-blur-md border border-white/10">
            <Radio className="w-3.5 h-3.5 text-[#739B85]" />
            <span className="font-mono">{formatTimer(elapsedSeconds)}</span>
          </div>

          <Badge variant="outline" className="hidden md:inline-flex bg-black/30 text-white/90 border-white/20 text-xs">
            {meeting.category || "Design"}
          </Badge>
        </div>

        {/* Enter Full Screen / Full Meeting Room Route */}
        <Link
          href={`/meeting/${meeting.roomId}`}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-black/40 hover:bg-black/60 text-white text-xs font-medium backdrop-blur-md border border-white/15 transition-all"
        >
          <span>{isVietnamese ? "Vào phòng họp" : "Full Room"}</span>
          <Maximize2 className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Active Speaker Info Overlay */}
      <div className="relative z-10 px-5 mb-auto">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-black/50 backdrop-blur-md border border-white/10 text-white text-xs shadow-md">
          <span className="relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#739B85] opacity-75" />
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#739B85]" />
          </span>
          <span className="font-semibold">{activeSpeaker.name}</span>
          <span className="text-white/60">{isVietnamese ? "đang phát biểu" : "is speaking"}</span>
          <Volume2 className="w-3.5 h-3.5 text-[#739B85] ml-1" />
        </div>
      </div>

      {/* Bottom Floating Meeting Controls */}
      <div className="relative z-10 p-4 sm:p-5 flex flex-col sm:flex-row items-center justify-between gap-3 bg-gradient-to-t from-black/80 to-transparent">
        {/* Meeting Title & Room Details */}
        <div className="text-left w-full sm:w-auto">
          <h2 className="text-white text-base sm:text-lg font-bold leading-tight drop-shadow-xs">
            {meeting.title}
          </h2>
          <p className="text-white/70 text-xs mt-0.5 font-mono">
            ID: {meeting.roomId} • {meeting.participants.length} participants connected
          </p>
        </div>

        {/* Floating Meeting Control Bar */}
        <div className="flex items-center gap-2 bg-black/50 backdrop-blur-md p-1.5 rounded-2xl border border-white/15 shadow-xl">
          {/* Mic Button */}
          <button
            onClick={() => setIsMuted(!isMuted)}
            title={isMuted ? "Unmute microphone" : "Mute microphone"}
            className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center transition-all ${
              isMuted
                ? "bg-[#D77F7F] text-white hover:bg-[#C86E6E]"
                : "bg-white/20 text-white hover:bg-white/30"
            }`}
          >
            {isMuted ? <MicOff className="w-4 h-4 sm:w-5 sm:h-5" /> : <Mic className="w-4 h-4 sm:w-5 sm:h-5" />}
          </button>

          {/* Camera Button */}
          <button
            onClick={() => setIsVideoOff(!isVideoOff)}
            title={isVideoOff ? "Turn on camera" : "Turn off camera"}
            className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center transition-all ${
              isVideoOff
                ? "bg-[#D77F7F] text-white hover:bg-[#C86E6E]"
                : "bg-white/20 text-white hover:bg-white/30"
            }`}
          >
            {isVideoOff ? <VideoOff className="w-4 h-4 sm:w-5 sm:h-5" /> : <Video className="w-4 h-4 sm:w-5 sm:h-5" />}
          </button>

          {/* Share Screen Button */}
          <button
            onClick={() => setIsSharing(!isSharing)}
            title={isSharing ? "Stop sharing screen" : "Share screen"}
            className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center transition-all ${
              isSharing
                ? "bg-[#739B85] text-white"
                : "bg-white/20 text-white hover:bg-white/30"
            }`}
          >
            <Share2 className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>

          {/* More Options Dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                title="More settings"
                className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-white/20 text-white hover:bg-white/30 flex items-center justify-center transition-all"
              >
                <MoreHorizontal className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuItem className="text-xs">
                Switch Audio Device
              </DropdownMenuItem>
              <DropdownMenuItem className="text-xs">
                Virtual Background & Blur
              </DropdownMenuItem>
              <DropdownMenuItem className="text-xs">
                Meeting Performance Stats
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Leave Meeting Button */}
          <button
            onClick={() => setLeftMeeting(true)}
            title="Leave meeting"
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[#D77F7F] text-white hover:bg-[#C86E6E] flex items-center justify-center transition-all shadow-md ml-1"
          >
            <PhoneOff className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
        </div>
      </div>
    </div>
  );
}

