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
  Monitor,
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
  hideVideo?: boolean;
}

export function VideoTile({
  participant,
  isPinned,
  onPin,
  isSelf,
  mediaStream,
  hideVideo = false,
}: VideoTileProps) {
  const { t, isVietnamese } = useLanguage();
  const videoRef = React.useRef<HTMLVideoElement | null>(null);
  const audioRef = React.useRef<HTMLAudioElement | null>(null);
  const [hasLiveFrame, setHasLiveFrame] = React.useState(false);
  const [audioBlockedStream, setAudioBlockedStream] = React.useState<MediaStream | null>(null);
  const audioBlocked = Boolean(mediaStream && audioBlockedStream === mediaStream);
  const isSpeaking = participant.isSpeaking;
  const shouldRenderVideo = Boolean(mediaStream && !participant.isCameraOff && !hideVideo);

  // Dedicated remote audio playback — ALWAYS active even when camera is off!
  React.useEffect(() => {
    const audioEl = audioRef.current;
    if (!audioEl || isSelf) return;

    if (!mediaStream) {
      audioEl.srcObject = null;
      return;
    }

    audioEl.srcObject = mediaStream;
    audioEl.muted = false;

    const tryPlayAudio = async () => {
      try {
        await audioEl.play();
        setAudioBlockedStream(null);
      } catch {
        setAudioBlockedStream(mediaStream);
      }
    };

    const handleAudioTrackReady = () => {
      audioEl.srcObject = mediaStream;
      void tryPlayAudio();
    };

    mediaStream.addEventListener("addtrack", handleAudioTrackReady);
    mediaStream.getAudioTracks().forEach((at) => {
      at.addEventListener("unmute", handleAudioTrackReady);
    });

    void tryPlayAudio();

    return () => {
      mediaStream.removeEventListener("addtrack", handleAudioTrackReady);
      mediaStream.getAudioTracks().forEach((at) => {
        at.removeEventListener("unmute", handleAudioTrackReady);
      });
    };
  }, [mediaStream, isSelf]);

  // Video-only playback (always muted so audio plays cleanly via <audio> without echo)
  React.useEffect(() => {
    const el = videoRef.current;
    if (!el) return;

    if (shouldRenderVideo && mediaStream) {
      el.srcObject = mediaStream;
      el.muted = true;
      setHasLiveFrame(el.videoWidth > 0);
      const tryPlay = async () => {
        try {
          await el.play();
        } catch {
          // Ignore muted autoplay race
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
  }, [mediaStream, shouldRenderVideo]);

  return (
    <div
      className={`relative w-full h-full min-h-[195px] rounded-2xl overflow-hidden bg-paper-deep flex flex-col justify-between p-3.5 transition-all select-none group border shadow-xs ${
        isSpeaking
          ? "border-accent ring-2 ring-accent/35"
          : "border-line hover:border-accent/40"
      }`}
    >
      {/* Dedicated remote audio element — always mounted even when camera is off */}
      {!isSelf && <audio ref={audioRef} autoPlay playsInline className="hidden" />}

      {/* Video Stream or Ceramic Avatar Fallback */}
      {participant.isCameraOff || hideVideo ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-paper-deep">
          <div className="studio-blueprint-grid absolute inset-0 opacity-60 pointer-events-none" />
          <Avatar className="w-20 h-20 sm:w-24 sm:h-24 border-2 border-paper relative z-10 shadow-sm">
            {participant.avatar ? (
              <AvatarImage src={participant.avatar} alt={participant.name} />
            ) : null}
            <AvatarFallback className="bg-accent text-accent-ink text-xl font-bold">
              {getInitials(participant.name)}
            </AvatarFallback>
          </Avatar>
          {!hideVideo && (
            <span className="text-ink-soft text-xs mt-3.5 flex items-center gap-1.5 relative z-10 bg-paper/90 border border-line px-3 py-1 rounded-full">
              <VideoOff className="w-3.5 h-3.5 text-coral" />
              {t.cameraDisabledNotice}
            </span>
          )}
        </div>
      ) : mediaStream ? (
        <div className="absolute inset-0 z-0 bg-paper-deep flex items-center justify-center overflow-hidden">
          {!hasLiveFrame && (
            <div className="absolute inset-0 z-0 flex flex-col items-center justify-center bg-paper-deep">
              <Avatar className="w-20 h-20 sm:w-24 sm:h-24 border-2 border-paper">
                {participant.avatar ? (
                  <AvatarImage src={participant.avatar} alt={participant.name} />
                ) : null}
                <AvatarFallback className="bg-accent text-accent-ink text-xl font-bold">
                  {getInitials(participant.name)}
                </AvatarFallback>
              </Avatar>
            </div>
          )}
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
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
          <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-black/20 pointer-events-none" />
        </div>
      ) : (
        <div className="absolute inset-0 z-0 flex flex-col items-center justify-center bg-paper-deep">
          <div className="studio-blueprint-grid absolute inset-0 opacity-60 pointer-events-none" />
          <Avatar className="w-20 h-20 sm:w-24 sm:h-24 border-2 border-paper relative z-10 shadow-sm">
            {participant.avatar ? (
              <AvatarImage src={participant.avatar} alt={participant.name} />
            ) : null}
            <AvatarFallback className="bg-accent text-accent-ink text-xl font-bold">
              {getInitials(participant.name)}
            </AvatarFallback>
          </Avatar>
        </div>
      )}

      {/* Unblock audio button if browser autoplay blocked remote sound (works even when camera is off) */}
      {audioBlocked && !isSelf && mediaStream && (
        <div className="absolute inset-x-0 bottom-14 z-20 flex justify-center pointer-events-none">
          <button
            type="button"
            onClick={() => {
              if (audioRef.current) {
                audioRef.current.muted = false;
                void audioRef.current
                  .play()
                  .then(() => setAudioBlockedStream(null))
                  .catch(() => {});
              }
            }}
            className="pointer-events-auto px-3.5 py-1.5 rounded-full bg-accent text-accent-ink text-xs font-semibold cursor-pointer shadow-md"
          >
            {isVietnamese ? "Chạm để bật tiếng" : "Tap to unmute audio"}
          </button>
        </div>
      )}

      {/* Top Overlay */}
      <div className="relative z-10 flex items-center justify-between w-full">
        <div className="flex items-center gap-1.5 flex-wrap">
          {participant.isHandRaised && (
            <div className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-accent text-accent-ink text-[11px] font-semibold shadow-xs">
              <Hand className="w-3 h-3" />
              <span>{isVietnamese ? "Giơ tay" : "Raised hand"}</span>
            </div>
          )}

          {participant.role === "Host" && (
            <div className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-paper/90 border border-line text-ink text-[11px] font-semibold shadow-xs">
              <Crown className="w-3 h-3 text-accent" />
              <span>{t.hostBadge}</span>
            </div>
          )}

          {participant.isScreenSharing && (
            <div className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-accent text-accent-ink text-[11px] font-semibold shadow-xs">
              <Monitor className="w-3 h-3" />
              <span>{isVietnamese ? "Đang trình chiếu" : "Presenting"}</span>
            </div>
          )}

          {isSpeaking && (
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-accent text-accent-ink text-[11px] font-semibold shadow-xs">
              <VoiceWaveBars className="h-3" barClassName="bg-current" />
              <span>{isVietnamese ? "Đang nói" : "Speaking"}</span>
            </div>
          )}

          {isSelf && mediaStream && !participant.isCameraOff && (
            <div className="hidden sm:flex items-center gap-1 px-2.5 py-1 rounded-full bg-paper/90 border border-line text-ink text-[11px] font-semibold shadow-xs">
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
          className={`p-2 rounded-lg transition-opacity cursor-pointer border ${
            isPinned
              ? "bg-accent text-accent-ink border-accent"
              : "bg-paper/85 border-line text-ink hover:bg-paper opacity-0 group-hover:opacity-100"
          }`}
        >
          <Pin className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Bottom Overlay */}
      <div className="relative z-10 flex items-center justify-between w-full">
        <div className="flex items-center gap-2 px-2.5 py-1 rounded-lg bg-paper/90 border border-line text-ink text-xs max-w-[80%] shadow-xs">
          <span className="font-semibold truncate">
            {participant.name} {isSelf && `(${t.youBadge})`}
          </span>
        </div>

        <div
          className={`w-7 h-7 rounded-full flex items-center justify-center border shadow-xs ${
            participant.isMuted
              ? "bg-coral text-coral-ink border-coral"
              : "bg-paper/90 border-line text-moss"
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
