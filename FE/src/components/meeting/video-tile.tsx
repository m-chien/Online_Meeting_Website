"use client";

import * as React from "react";
import {
  Mic,
  MicOff,
  VideoOff,
  Pin,
  Hand,
  Crown,
  Video,
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { VoiceWaveBars } from "@/components/ui/brand-icons";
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
  const [hasLiveFrame, setHasLiveFrame] = React.useState(false);
  const [autoplayMutedFallback, setAutoplayMutedFallback] = React.useState(false);
  const isSpeaking = participant.isSpeaking;

  React.useEffect(() => {
    const el = videoRef.current;
    if (!el) return;

    if (mediaStream && !participant.isCameraOff) {
      el.srcObject = mediaStream;
      setHasLiveFrame(el.videoWidth > 0);
      const tryPlay = async () => {
        try {
          await el.play();
        } catch {
          if (!isSelf && !el.muted) {
            el.muted = true;
            setAutoplayMutedFallback(true);
            await el.play().catch(() => {});
          }
        }
        if (el.videoWidth > 0) setHasLiveFrame(true);
      };

      const handleTrackReady = () => {
        el.srcObject = mediaStream;
        void tryPlay();
      };

      mediaStream.addEventListener("addtrack", handleTrackReady);
      mediaStream.getVideoTracks().forEach((vt) => {
        vt.addEventListener("unmute", handleTrackReady);
      });

      void tryPlay();

      return () => {
        mediaStream.removeEventListener("addtrack", handleTrackReady);
        mediaStream.getVideoTracks().forEach((vt) => {
          vt.removeEventListener("unmute", handleTrackReady);
        });
      };
    } else {
      el.srcObject = null;
      setHasLiveFrame(false);
    }
  }, [mediaStream, participant.isCameraOff, isSelf]);

  return (
    <div
      className={`relative w-full h-full min-h-[195px] rounded-2xl overflow-hidden bg-room-soft flex flex-col justify-between p-3.5 transition-all select-none group border ${
        isSpeaking
          ? "border-[#73B39F] ring-2 ring-[#73B39F]/35"
          : "border-white/12 hover:border-white/25"
      }`}
    >
      {/* Video Stream or Avatar Fallback */}
      {participant.isCameraOff ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-room-soft">
          <Avatar className="w-20 h-20 sm:w-24 sm:h-24 border border-white/15 relative z-10">
            {participant.avatar ? (
              <AvatarImage src={participant.avatar} alt={participant.name} />
            ) : null}
            <AvatarFallback className="bg-[#2E6254] text-white text-xl font-bold">
              {getInitials(participant.name)}
            </AvatarFallback>
          </Avatar>
          <span className="text-white/70 text-xs mt-3.5 flex items-center gap-1.5 relative z-10 bg-black/45 px-3 py-1 rounded-full">
            <VideoOff className="w-3.5 h-3.5 text-danger" />
            {t.cameraDisabledNotice}
          </span>
        </div>
      ) : mediaStream ? (
        <div className="absolute inset-0 z-0 bg-room-soft flex items-center justify-center overflow-hidden">
          {!hasLiveFrame && (
            <div className="absolute inset-0 z-0 flex flex-col items-center justify-center bg-room-soft">
              <Avatar className="w-20 h-20 sm:w-24 sm:h-24 border border-white/15">
                {participant.avatar ? (
                  <AvatarImage src={participant.avatar} alt={participant.name} />
                ) : null}
                <AvatarFallback className="bg-white/10 text-white text-xl font-semibold">
                  {getInitials(participant.name)}
                </AvatarFallback>
              </Avatar>
            </div>
          )}
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted={isSelf || autoplayMutedFallback}
            onLoadedData={(e) => {
              if (e.currentTarget.videoWidth > 0) setHasLiveFrame(true);
            }}
            onPlaying={(e) => {
              if (e.currentTarget.videoWidth > 0) setHasLiveFrame(true);
            }}
            onResize={(e) => {
              if (e.currentTarget.videoWidth > 0) setHasLiveFrame(true);
            }}
            className={`w-full h-full object-cover transition-opacity duration-200 ${
              isSelf ? "-scale-x-100" : ""
            } ${hasLiveFrame ? "opacity-100" : "opacity-0"}`}
          />
          {autoplayMutedFallback && !isSelf && (
            <button
              type="button"
              onClick={() => {
                if (videoRef.current) {
                  videoRef.current.muted = false;
                  void videoRef.current.play().catch(() => {});
                }
                setAutoplayMutedFallback(false);
              }}
              className="relative z-20 px-3 py-1.5 rounded-full bg-accent text-white text-xs font-medium cursor-pointer shadow-md"
            >
              {isVietnamese ? "Chạm để bật tiếng" : "Tap to unmute audio"}
            </button>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/25 pointer-events-none" />
        </div>
      ) : (
        <div className="absolute inset-0 z-0 flex flex-col items-center justify-center bg-room-soft">
          <Avatar className="w-20 h-20 sm:w-24 sm:h-24 border border-white/15">
            {participant.avatar ? (
              <AvatarImage src={participant.avatar} alt={participant.name} />
            ) : null}
            <AvatarFallback className="bg-[#2E6254] text-white text-xl font-bold">
              {getInitials(participant.name)}
            </AvatarFallback>
          </Avatar>
        </div>
      )}

      {/* Top Overlay */}
      <div className="relative z-10 flex items-center justify-between w-full">
        <div className="flex items-center gap-1.5 flex-wrap">
          {participant.isHandRaised && (
            <div className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-accent text-white text-[11px] font-medium">
              <Hand className="w-3 h-3" />
              <span>{isVietnamese ? "Giơ tay" : "Raised hand"}</span>
            </div>
          )}

          {participant.role === "Host" && (
            <div className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/55 backdrop-blur-sm text-white text-[11px] font-medium">
              <Crown className="w-3 h-3 text-accent" />
              <span>{t.hostBadge}</span>
            </div>
          )}

          {isSpeaking && (
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-accent text-white text-[11px] font-medium">
              <VoiceWaveBars className="h-3" barClassName="bg-white" />
              <span>{isVietnamese ? "Đang nói" : "Speaking"}</span>
            </div>
          )}

          {isSelf && mediaStream && !participant.isCameraOff && (
            <div className="hidden sm:flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/55 backdrop-blur-sm text-white/90 text-[11px] font-medium">
              <Video className="w-3 h-3 text-moss" />
              <span>HD</span>
            </div>
          )}
        </div>

        {/* Pin button */}
        <button
          type="button"
          onClick={onPin}
          title={
            isPinned
              ? isVietnamese
                ? "Bỏ ghim"
                : "Unpin participant"
              : isVietnamese
              ? "Ghim người này"
              : "Pin participant"
          }
          className={`p-2 rounded-lg transition-opacity cursor-pointer ${
            isPinned
              ? "bg-accent text-white"
              : "bg-black/55 backdrop-blur-sm text-white/80 hover:text-white opacity-0 group-hover:opacity-100"
          }`}
        >
          <Pin className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Bottom Overlay */}
      <div className="relative z-10 flex items-center justify-between w-full">
        <div className="flex items-center gap-2 px-2.5 py-1 rounded-lg bg-black/60 backdrop-blur-sm text-white text-xs max-w-[80%]">
          <span className="font-medium truncate">
            {participant.name} {isSelf && `(${t.youBadge})`}
          </span>
        </div>

        <div
          className={`w-7 h-7 rounded-full flex items-center justify-center ${
            participant.isMuted
              ? "bg-danger text-white"
              : "bg-black/60 backdrop-blur-sm text-moss"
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
