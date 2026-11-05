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
}: VideoGridProps) {
  const { t, isVietnamese } = useLanguage();
  const screenVideoRef = React.useRef<HTMLVideoElement | null>(null);

  // Bind screen stream to presentation video element
  React.useEffect(() => {
    if (screenVideoRef.current && screenStream) {
      screenVideoRef.current.srcObject = screenStream;
    }
  }, [screenStream]);

  // If a participant is pinned or speaker mode is active
  const pinnedParticipant = pinnedId
    ? participants.find((p) => p.id === pinnedId)
    : participants.find((p) => p.isSpeaking) || participants[0];

  const otherParticipants = participants.filter(
    (p) => p.id !== pinnedParticipant?.id
  );

  if (isScreenSharing) {
    return (
      <div className="flex-1 flex flex-col lg:flex-row gap-4 p-4 min-h-0 overflow-hidden">
        {/* Main Screen Share Preview */}
        <div className="flex-1 relative rounded-2xl bg-[#0F1722] border border-white/10 flex flex-col justify-between p-4 overflow-hidden shadow-2xl">
          <div className="relative z-10 flex items-center justify-between">
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-black/70 backdrop-blur-md text-white text-xs">
              <Monitor className="w-4 h-4 text-[#739B85]" />
              <span className="font-semibold">{screenSharerName || "Alex Morgan"}</span>
              <span className="text-white/70">{t.isSharingScreen}</span>
            </div>
            <span className="px-2.5 py-1 rounded-lg bg-black/50 text-white/90 text-[11px] font-mono border border-white/10">
              {isVietnamese ? "Trực tiếp 1080p • 60 FPS" : "1080p • 60 FPS Live"}
            </span>
          </div>

          {/* Real Screen Share Video Track if available, else high-fidelity architectural presentation graphic */}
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
              <div className="w-full max-w-2xl bg-white rounded-xl shadow-2xl p-6 text-[#263345] transform scale-95 sm:scale-100">
                <div className="flex items-center justify-between pb-4 border-b border-[#E5E9EE]">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-[#D77F7F]" />
                    <div className="w-3 h-3 rounded-full bg-[#D9B36D]" />
                    <div className="w-3 h-3 rounded-full bg-[#739B85]" />
                    <span className="text-xs font-bold text-[#7B8795] ml-2">
                      MeetSpace Architecture & High-Concurrency SFU Media Flow
                    </span>
                  </div>
                  <span className="text-[11px] text-[#7B8795]">{isVietnamese ? "Bảo mật" : "Confidential"}</span>
                </div>
                <div className="mt-4 space-y-3">
                  <h4 className="text-base font-bold text-[#293B52]">
                    {isVietnamese ? "Hệ thống Truyền thông SFU Đa luồng" : "SFU High-Concurrency Media Flow"}
                  </h4>
                  <p className="text-xs text-[#7B8795] leading-relaxed">
                    {isVietnamese
                      ? "Độ trễ truyền hình ảnh dưới 50ms nhờ kiến trúc Selective Forwarding Unit kết hợp LiveKit WebRTC và MongoDB cluster."
                      : "Selective Forwarding Unit ensures sub-50ms glass-to-glass latency with dynamic bitrate adaptation and opus audio codec fidelity."}
                  </p>
                  <div className="grid grid-cols-3 gap-2 pt-2">
                    <div className="p-2.5 rounded-lg bg-[#E8EEF5] text-center">
                      <span className="text-[10px] text-[#7B8795] uppercase block">Video Codec</span>
                      <span className="text-xs font-bold text-[#293B52]">VP9 / AV1</span>
                    </div>
                    <div className="p-2.5 rounded-lg bg-[#EBF2EE] text-center">
                      <span className="text-[10px] text-[#7B8795] uppercase block">Audio Bitrate</span>
                      <span className="text-xs font-bold text-[#739B85]">128 kbps Fullband</span>
                    </div>
                    <div className="p-2.5 rounded-lg bg-[#F8F2EB] text-center">
                      <span className="text-[10px] text-[#7B8795] uppercase block">Database</span>
                      <span className="text-xs font-bold text-[#D4A477]">MongoDB 7.0</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="relative z-10 flex items-center justify-end">
            <button className="p-2 rounded-lg bg-black/60 text-white hover:bg-black/80 backdrop-blur-md">
              <Maximize2 className="w-4 h-4" />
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
                  mediaStream={isSelf ? localStream : undefined}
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

  // Speaker mode
  if (layoutMode === "speaker" && pinnedParticipant) {
    const isPinnedSelf = pinnedParticipant.id === "user-current";
    return (
      <div className="flex-1 flex flex-col gap-4 p-4 min-h-0 overflow-hidden">
        {/* Main Focused Participant */}
        <div className="flex-1 min-h-[300px]">
          <VideoTile
            participant={pinnedParticipant}
            isSelf={isPinnedSelf}
            mediaStream={isPinnedSelf ? localStream : undefined}
            isPinned={true}
            onPin={() => onPin(pinnedParticipant.id)}
          />
        </div>

        {/* Thumbnail strip of other participants */}
        <div className="h-32 sm:h-36 flex gap-3 overflow-x-auto pb-1 shrink-0">
          {otherParticipants.map((p) => {
            const isSelf = p.id === "user-current";
            return (
              <div key={p.id} className="w-44 sm:w-52 shrink-0 h-full">
                <VideoTile
                  participant={p}
                  isSelf={isSelf}
                  mediaStream={isSelf ? localStream : undefined}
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

  // Gallery Mode: Dynamic Grid calculation based on participant count
  const getGridCols = (count: number) => {
    if (count <= 1) return "grid-cols-1";
    if (count === 2) return "grid-cols-1 sm:grid-cols-2";
    if (count <= 4) return "grid-cols-1 sm:grid-cols-2";
    if (count <= 6) return "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3";
    return "grid-cols-2 sm:grid-cols-3 lg:grid-cols-4";
  };

  return (
    <div className="flex-1 p-4 min-h-0 overflow-y-auto flex items-center justify-center">
      <div
        className={`w-full h-full grid ${getGridCols(participants.length)} gap-3 max-h-[85vh]`}
      >
        {participants.map((p) => {
          const isSelf = p.id === "user-current";
          return (
            <VideoTile
              key={p.id}
              participant={p}
              isSelf={isSelf}
              mediaStream={isSelf ? localStream : undefined}
              isPinned={p.id === pinnedId}
              onPin={() => onPin(p.id)}
            />
          );
        })}
      </div>
    </div>
  );
}
