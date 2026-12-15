"use client";

import * as React from "react";
import { VideoTile } from "./video-tile";
import { Participant } from "@/types";
import { Monitor, Maximize2 } from "lucide-react";
import { useLanguage } from "@/lib/i18n";

interface VideoGridProps {
  participants: Participant[];
  layoutMode: "gallery" | "speaker";
  pinnedId: string | null;
  onPin: (id: string) => void;
  isScreenSharing?: boolean;
  screenSharerName?: string;
  localStream?: MediaStream | null;
  screenStream?: MediaStream | null;
  remoteScreenSharer?: { peerId: string; name: string } | null;
  remoteStreams?: Record<string, MediaStream>;
}

export function VideoGrid({
  participants,
  layoutMode,
  pinnedId,
  onPin,
  isScreenSharing,
  screenSharerName,
  localStream,
  screenStream,
  remoteScreenSharer,
  remoteStreams,
}: VideoGridProps) {
  const { t, isVietnamese } = useLanguage();
  const screenVideoRef = React.useRef<HTMLVideoElement | null>(null);

  const remoteSharedStream = React.useMemo(() => {
    if (!remoteScreenSharer || !remoteStreams) return null;
    return (
      remoteStreams[remoteScreenSharer.peerId] ||
      remoteStreams[remoteScreenSharer.name] ||
      null
    );
  }, [remoteScreenSharer, remoteStreams]);

  const activeScreenStream = isScreenSharing && screenStream ? screenStream : remoteSharedStream;
  const activePresenterName = isScreenSharing
    ? screenSharerName
    : remoteScreenSharer?.name || screenSharerName;
  const showScreenStage = Boolean(isScreenSharing || remoteScreenSharer);

  React.useEffect(() => {
    const el = screenVideoRef.current;
    if (!el) return;

    if (activeScreenStream) {
      el.srcObject = activeScreenStream;
      el.muted = true;
      const tryPlay = async () => {
        try {
          await el.play();
        } catch {
          // Ignore muted autoplay race
        }
      };

      const handleTrackReady = () => {
        el.srcObject = activeScreenStream;
        void tryPlay();
      };

      activeScreenStream.addEventListener("addtrack", handleTrackReady);
      activeScreenStream.getVideoTracks().forEach((vt) => {
        vt.addEventListener("unmute", handleTrackReady);
      });

      void tryPlay();

      return () => {
        activeScreenStream.removeEventListener("addtrack", handleTrackReady);
        activeScreenStream.getVideoTracks().forEach((vt) => {
          vt.removeEventListener("unmute", handleTrackReady);
        });
      };
    } else {
      el.srcObject = null;
    }
  }, [activeScreenStream]);

  const getParticipantStream = (p: Participant) => {
    if (p.id === "user-current") return localStream;
    if (!remoteStreams) return undefined;
    return remoteStreams[p.id] || remoteStreams[p.name] || undefined;
  };

  const pinnedParticipant = pinnedId
    ? participants.find((p) => p.id === pinnedId)
    : participants.find((p) => p.isSpeaking) || participants[0];

  const otherParticipants = participants.filter(
    (p) => p.id !== pinnedParticipant?.id
  );

  if (showScreenStage) {
    return (
      <div className="flex-1 flex flex-col lg:flex-row gap-4 p-4 sm:p-5 min-h-0 overflow-hidden">
        {/* Main Screen Share Stage */}
        <div className="flex-1 relative rounded-2xl bg-paper-deep border border-line flex flex-col justify-between p-4 overflow-hidden shadow-xs min-h-[260px]">
          <div className="relative z-10 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-paper/95 border border-line text-ink text-xs shadow-xs">
              <Monitor className="w-4 h-4 text-accent" />
              <span className="font-bold">
                {activePresenterName || (isVietnamese ? "Thành viên" : "Presenter")}
              </span>
              <span className="text-ink-soft">{t.isSharingScreen}</span>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-coral-soft border border-coral/30 text-[#A34B42] dark:text-[#E59990] text-[11px] font-mono font-semibold">
              {isVietnamese ? "Trực tiếp HD" : "Live HD"}
            </span>
          </div>

          {activeScreenStream ? (
            <div className="absolute inset-0 flex items-center justify-center bg-[#1B1715] z-0">
              <video
                ref={screenVideoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-contain"
              />
            </div>
          ) : (
            <div className="absolute inset-0 flex items-center justify-center p-8 z-0">
              <div className="w-full max-w-xl bg-paper text-ink rounded-2xl border border-line p-6 space-y-2.5 text-center shadow-sm">
                <h4 className="text-base font-bold">
                  {isVietnamese
                    ? "Đang nhận luồng chia sẻ màn hình..."
                    : "Connecting to shared screen..."}
                </h4>
                <p className="text-xs text-ink-soft leading-relaxed">
                  {isVietnamese
                    ? "Màn hình trình chiếu sẽ hiển thị ngay khi kết nối WebRTC đồng bộ xong."
                    : "The presented screen will appear as soon as WebRTC video frames arrive."}
                </p>
              </div>
            </div>
          )}

          <div className="relative z-10 flex items-center justify-end">
            <button
              type="button"
              onClick={() => screenVideoRef.current?.requestFullscreen?.()}
              aria-label="Toàn màn hình"
              className="p-2 rounded-xl bg-paper/90 border border-line text-ink hover:bg-paper transition-colors cursor-pointer shadow-xs"
            >
              <Maximize2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Side thumbnail strip during screen sharing */}
        <div className="w-full lg:w-64 flex lg:flex-col gap-3 overflow-x-auto lg:overflow-y-auto shrink-0 max-h-48 lg:max-h-full">
          {participants.map((p) => {
            const isSelf = p.id === "user-current";
            const isRemotePresenter =
              !isSelf &&
              Boolean(remoteScreenSharer) &&
              (p.id === remoteScreenSharer?.peerId ||
                Boolean(remoteScreenSharer?.name && p.name === remoteScreenSharer.name));
            return (
              <div key={p.id} className="min-w-[160px] lg:min-w-0 h-32 lg:h-36">
                <VideoTile
                  participant={p}
                  isSelf={isSelf}
                  mediaStream={getParticipantStream(p)}
                  hideVideo={isRemotePresenter}
                  isPinned={p.id === pinnedId}
                  onPin={() => onPin(p.id)}
                />
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (layoutMode === "speaker" && pinnedParticipant) {
    const isPinnedSelf = pinnedParticipant.id === "user-current";
    return (
      <div className="flex-1 flex flex-col gap-4 p-4 sm:p-5 min-h-0 overflow-hidden">
        <div className="flex-1 min-h-[300px]">
          <VideoTile
            participant={pinnedParticipant}
            isSelf={isPinnedSelf}
            mediaStream={getParticipantStream(pinnedParticipant)}
            isPinned={true}
            onPin={() => onPin(pinnedParticipant.id)}
          />
        </div>

        <div className="h-32 sm:h-36 flex gap-3 overflow-x-auto pb-1 shrink-0">
          {otherParticipants.map((p) => {
            const isSelf = p.id === "user-current";
            return (
              <div key={p.id} className="w-44 sm:w-52 shrink-0 h-full">
                <VideoTile
                  participant={p}
                  isSelf={isSelf}
                  mediaStream={getParticipantStream(p)}
                  isPinned={false}
                  onPin={() => onPin(p.id)}
                />
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  const getGridCols = (count: number) => {
    if (count <= 1) return "grid-cols-1 max-w-4xl mx-auto";
    if (count === 2) return "grid-cols-1 sm:grid-cols-2 max-w-6xl mx-auto";
    if (count <= 4) return "grid-cols-1 sm:grid-cols-2";
    if (count <= 6) return "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3";
    return "grid-cols-2 sm:grid-cols-3 lg:grid-cols-4";
  };

  return (
    <div className="flex-1 p-4 sm:p-5 min-h-0 overflow-y-auto flex items-center justify-center">
      <div className={`w-full h-full grid ${getGridCols(participants.length)} gap-3.5 max-h-[84vh]`}>
        {participants.map((p) => {
          const isSelf = p.id === "user-current";
          return (
            <VideoTile
              key={p.id}
              participant={p}
              isSelf={isSelf}
              mediaStream={getParticipantStream(p)}
              isPinned={p.id === pinnedId}
              onPin={() => onPin(p.id)}
            />
          );
        })}
      </div>
    </div>
  );
}
