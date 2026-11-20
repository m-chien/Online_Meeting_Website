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
  remoteStreams,
}: VideoGridProps) {
  const { t, isVietnamese } = useLanguage();
  const screenVideoRef = React.useRef<HTMLVideoElement | null>(null);

  React.useEffect(() => {
    if (screenVideoRef.current && screenStream) {
      screenVideoRef.current.srcObject = screenStream;
    }
  }, [screenStream]);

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

  if (isScreenSharing) {
    return (
      <div className="flex-1 flex flex-col lg:flex-row gap-4 p-4 sm:p-5 min-h-0 overflow-hidden">
        {/* Main Screen Share Preview */}
        <div className="flex-1 relative rounded-sm bg-room-soft border border-paper/20 flex flex-col justify-between p-4 overflow-hidden">
          <div className="relative z-10 flex items-center justify-between">
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-sm bg-room border border-paper/20 text-paper text-xs">
              <Monitor className="w-4 h-4 text-moss" strokeWidth={1.5} />
              <span className="font-semibold">
                {screenSharerName || (isVietnamese ? "Thành viên" : "Presenter")}
              </span>
              <span className="text-paper/70">{t.isSharingScreen}</span>
            </div>
            <span className="px-2.5 py-1 rounded-sm bg-room text-paper/85 text-[11px] font-mono border border-paper/15">
              {isVietnamese ? "Trực tiếp HD" : "Live HD"}
            </span>
          </div>

          {screenStream ? (
            <div className="absolute inset-0 flex items-center justify-center bg-black z-0">
              <video
                ref={screenVideoRef}
                autoPlay
                playsInline
                className="w-full h-full object-contain"
              />
            </div>
          ) : (
            <div className="absolute inset-0 flex items-center justify-center p-8 z-0">
              <div className="w-full max-w-xl bg-paper text-ink rounded-sm border border-ink shadow-hard p-6 space-y-3">
                <span className="font-mono text-[10px] uppercase tracking-wider text-accent">
                  {isVietnamese ? "TRÌNH CHIẾU MÀN HÌNH" : "SCREEN SHARE"}
                </span>
                <h4 className="font-editorial text-xl font-medium">
                  {isVietnamese ? "Chia sẻ màn hình cuộc họp" : "Live Screen Sharing"}
                </h4>
                <p className="text-xs text-ink-soft leading-relaxed">
                  {isVietnamese
                    ? "Hình ảnh và âm thanh được truyền trực tiếp qua kết nối WebRTC độ trễ thấp."
                    : "Direct real-time WebRTC screen sharing and audio streaming."}
                </p>
              </div>
            </div>
          )}

          <div className="relative z-10 flex items-center justify-end">
            <button
              type="button"
              onClick={() => screenVideoRef.current?.requestFullscreen?.()}
              aria-label="Toàn màn hình"
              className="editorial-focus p-2 rounded-sm bg-room text-paper hover:bg-room-soft border border-paper/20 cursor-pointer"
            >
              <Maximize2 className="w-4 h-4" strokeWidth={1.5} />
            </button>
          </div>
        </div>

        {/* Side thumbnail strip during screen sharing */}
        <div className="w-full lg:w-64 flex lg:flex-col gap-3 overflow-x-auto lg:overflow-y-auto shrink-0 max-h-48 lg:max-h-full">
          {participants.map((p) => {
            const isSelf = p.id === "user-current";
            return (
              <div key={p.id} className="min-w-[160px] lg:min-w-0 h-32 lg:h-36">
                <VideoTile
                  participant={p}
                  isSelf={isSelf}
                  mediaStream={getParticipantStream(p)}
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
