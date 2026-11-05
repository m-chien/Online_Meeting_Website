"use client";

import * as React from "react";
import {
  Mic,
  MicOff,
  VideoOff,
  Pin,
  Hand,
  Crown,
  Volume2,
  Video,
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Participant } from "@/types";
import { getInitials } from "@/lib/utils";
import { useLanguage } from "@/lib/i18n";

interface VideoTileProps {
  participant: Participant;
  isPinned?: boolean;
  onPin?: () => void;
  isSelf?: boolean;
  mediaStream?: MediaStream | null;
}

export function VideoTile({
  participant,
  isPinned,
  onPin,
  isSelf,
  mediaStream,
}: VideoTileProps) {
  const { t, isVietnamese } = useLanguage();
  const videoRef = React.useRef<HTMLVideoElement | null>(null);
  const isSpeaking = participant.isSpeaking;

  // Bind media stream to video element when stream or camera state changes
  React.useEffect(() => {
    if (videoRef.current) {
      if (mediaStream && !participant.isCameraOff) {
        videoRef.current.srcObject = mediaStream;
      } else {
        videoRef.current.srcObject = null;
      }
    }
  }, [mediaStream, participant.isCameraOff]);

  return (
    <div
      className={`relative w-full h-full min-h-[190px] rounded-2xl overflow-hidden bg-[#1B2737] flex flex-col justify-between p-3 border transition-all duration-200 select-none group shadow-md ${
        isSpeaking
          ? "border-[#739B85] ring-2 ring-[#739B85]/40 shadow-[#739B85]/20 shadow-lg"
          : "border-white/10 hover:border-white/20"
      }`}
    >
      {/* Video Stream or Avatar Fallback */}
      {participant.isCameraOff ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#1E2D3E]">
          <Avatar className="w-20 h-20 sm:w-24 sm:h-24 ring-2 ring-white/10 shadow-lg">
            <AvatarImage src={participant.avatar} />
            <AvatarFallback className="bg-[#293B52] text-white text-xl font-bold">
              {getInitials(participant.name)}
            </AvatarFallback>
          </Avatar>
          <span className="text-white/60 text-xs mt-3 flex items-center gap-1.5">
            <VideoOff className="w-3.5 h-3.5 text-[#D77F7F]" />
            {t.cameraDisabledNotice}
          </span>
        </div>
      ) : mediaStream ? (
        <div className="absolute inset-0 z-0 bg-black flex items-center justify-center overflow-hidden">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted={isSelf}
            className={`w-full h-full object-cover ${isSelf ? "-scale-x-100" : ""}`}
          />
          {/* Subtle gradient overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/30 pointer-events-none" />
        </div>
      ) : (
        <div className="absolute inset-0 z-0">
          <img
            src={participant.avatar || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=600&auto=format&fit=crop&q=80"}
            alt={participant.name}
            className="w-full h-full object-cover object-center filter brightness-[0.95]"
          />
          {/* Subtle gradient overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/30" />
        </div>
      )}

      {/* Top Overlay: Hand Raised / Role Badges / Webcam Status / Pin button */}
      <div className="relative z-10 flex items-center justify-between w-full">
        <div className="flex items-center gap-1.5 flex-wrap">
          {participant.isHandRaised && (
            <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#D4A477] text-white text-[10px] font-bold shadow-md animate-bounce">
              <Hand className="w-3 h-3" />
              <span>{isVietnamese ? "Giơ tay" : "Raised Hand"}</span>
            </div>
          )}

          {participant.role === "Host" && (
            <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#D4A477]/90 text-white text-[10px] font-bold">
              <Crown className="w-3 h-3" />
              <span>{t.hostBadge}</span>
            </div>
          )}

          {isSpeaking && (
            <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#739B85] text-white text-[10px] font-semibold">
              <Volume2 className="w-3 h-3 animate-pulse" />
              <span>{isVietnamese ? "Đang nói" : "Speaking"}</span>
            </div>
          )}

          {isSelf && mediaStream && !participant.isCameraOff && (
            <div className="hidden sm:flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#739B85]/90 text-white text-[10px] font-semibold shadow-xs">
              <Video className="w-3 h-3" />
              <span>{isVietnamese ? "Webcam HD" : "Webcam HD"}</span>
            </div>
          )}
        </div>

        {/* Pin button on hover */}
        <button
          onClick={onPin}
          title={isPinned ? (isVietnamese ? "Bỏ ghim" : "Unpin participant") : (isVietnamese ? "Ghim người này" : "Pin participant")}
          className={`p-1.5 rounded-lg backdrop-blur-md transition-all ${
            isPinned
              ? "bg-[#293B52] text-white"
              : "bg-black/40 text-white/70 hover:text-white opacity-0 group-hover:opacity-100"
          }`}
        >
          <Pin className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Bottom Overlay: Participant Name & Audio status */}
      <div className="relative z-10 flex items-center justify-between w-full">
        <div className="flex items-center gap-2 px-2.5 py-1 rounded-lg bg-black/60 backdrop-blur-md text-white text-xs max-w-[80%]">
          <span className="font-medium truncate">
            {participant.name} {isSelf && `(${t.youBadge})`}
          </span>
        </div>

        {/* Mic status icon */}
        <div
          className={`w-7 h-7 rounded-lg flex items-center justify-center backdrop-blur-md ${
            participant.isMuted
              ? "bg-[#D77F7F]/90 text-white"
              : "bg-black/60 text-[#739B85]"
          }`}
        >
          {participant.isMuted ? (
            <MicOff className="w-3.5 h-3.5" />
          ) : (
            <Mic className="w-3.5 h-3.5" />
          )}
        </div>
      </div>
    </div>
  );
}
