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
          // Mobile browsers sometimes block unmuted autoplay with remote audio; retry muted cleanly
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
      className={`relative w-full h-full min-h-[195px] rounded-sm overflow-hidden bg-room-soft flex flex-col justify-between p-3.5 transition-colors select-none group border ${
        isSpeaking ? "border-accent ring-1 ring-accent" : "border-paper/15 hover:border-paper/30"
      }`}
    >
      {/* Video Stream or Avatar Fallback */}
      {participant.isCameraOff ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-room-soft">
          <Avatar className="w-20 h-20 sm:w-24 sm:h-24 border border-paper/25 relative z-10">
            {participant.avatar ? (
              <AvatarImage src={participant.avatar} alt={participant.name} />
            ) : null}
            <AvatarFallback className="bg-room text-paper font-mono text-xl font-medium">
              {getInitials(participant.name)}
            </AvatarFallback>
          </Avatar>
          <span className="text-paper/75 font-mono text-[11px] mt-3.5 flex items-center gap-1.5 relative z-10 bg-room px-3 py-1 rounded-sm border border-paper/15">
            <VideoOff className="w-3.5 h-3.5 text-danger" strokeWidth={1.5} />
            {t.cameraDisabledNotice}
          </span>
        </div>
      ) : mediaStream ? (
        <div className="absolute inset-0 z-0 bg-room-soft flex items-center justify-center overflow-hidden">
          {!hasLiveFrame && (
            <div className="absolute inset-0 z-0 flex flex-col items-center justify-center bg-room-soft">
              <Avatar className="w-20 h-20 sm:w-24 sm:h-24 border border-paper/25">
                {participant.avatar ? (
                  <AvatarImage src={participant.avatar} alt={participant.name} />
                ) : null}
                <AvatarFallback className="bg-room text-paper font-mono text-xl font-medium">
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
              className="relative z-20 px-2.5 py-1 rounded-sm bg-accent text-accent-ink border border-ink font-mono text-[10px] uppercase tracking-wider cursor-pointer"
            >
              {isVietnamese ? "Chạm để bật tiếng" : "Tap to unmute audio"}
            </button>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-room/80 via-transparent to-room/35 pointer-events-none" />
        </div>
      ) : (
        <div className="absolute inset-0 z-0 flex flex-col items-center justify-center bg-room-soft">
          <Avatar className="w-20 h-20 sm:w-24 sm:h-24 border border-paper/25">
            {participant.avatar ? (
              <AvatarImage src={participant.avatar} alt={participant.name} />
            ) : null}
            <AvatarFallback className="bg-room text-paper font-mono text-xl font-medium">
              {getInitials(participant.name)}
            </AvatarFallback>
          </Avatar>
        </div>
      )}

      {/* Top Overlay */}
      <div className="relative z-10 flex items-center justify-between w-full">
        <div className="flex items-center gap-1.5 flex-wrap">
          {participant.isHandRaised && (
            <div className="flex items-center gap-1 px-2 py-0.5 rounded-sm bg-accent text-accent-ink font-mono text-[10px] uppercase tracking-wider border border-ink">
              <Hand className="w-3 h-3" strokeWidth={1.5} />
              <span>{isVietnamese ? "Giơ tay" : "Raised Hand"}</span>
            </div>
          )}

          {participant.role === "Host" && (
            <div className="flex items-center gap-1 px-2 py-0.5 rounded-sm bg-room text-paper font-mono text-[10px] uppercase tracking-wider border border-paper/20">
              <Crown className="w-3 h-3 text-accent" strokeWidth={1.5} />
              <span>{t.hostBadge}</span>
            </div>
          )}

          {isSpeaking && (
            <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-sm bg-accent text-accent-ink font-mono text-[10px] uppercase tracking-wider border border-ink">
              <VoiceWaveBars className="h-3" barClassName="bg-accent-ink" />
              <span>{isVietnamese ? "Đang nói" : "Speaking"}</span>
            </div>
          )}

          {isSelf && mediaStream && !participant.isCameraOff && (
            <div className="hidden sm:flex items-center gap-1 px-2 py-0.5 rounded-sm bg-room text-paper font-mono text-[10px] uppercase tracking-wider border border-paper/20">
              <Video className="w-3 h-3 text-moss" strokeWidth={1.5} />
              <span>Camera HD</span>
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
          className={`editorial-focus p-2 rounded-sm transition-opacity cursor-pointer border ${
            isPinned
              ? "bg-accent text-accent-ink border-ink"
              : "bg-room text-paper/80 hover:text-paper border-paper/20 opacity-0 group-hover:opacity-100"
          }`}
        >
          <Pin className="w-3.5 h-3.5" strokeWidth={1.5} />
        </button>
      </div>

      {/* Bottom Overlay */}
      <div className="relative z-10 flex items-center justify-between w-full">
        <div className="flex items-center gap-2 px-2.5 py-1 rounded-sm bg-room/90 border border-paper/15 text-paper text-xs max-w-[80%]">
          <span className="font-medium truncate">
            {participant.name} {isSelf && `(${t.youBadge})`}
          </span>
        </div>

        <div
          className={`w-7 h-7 rounded-sm flex items-center justify-center border ${
            participant.isMuted
              ? "bg-danger border-ink text-accent-ink"
              : "bg-room border-paper/20 text-moss"
          }`}
        >
          {participant.isMuted ? (
            <MicOff className="w-3.5 h-3.5" strokeWidth={1.5} />
          ) : (
            <Mic className="w-3.5 h-3.5" strokeWidth={1.5} />
          )}
        </div>
      </div>
    </div>
  );
}
