"use client";

import * as React from "react";
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  Share2,
  Users,
  MessageSquare,
  Hand,
  PhoneOff,
  Volume2,
  ThumbsUp,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/lib/i18n";

interface MeetingControlsProps {
  isMuted: boolean;
  onToggleMic: () => void;
  isCameraOff: boolean;
  onToggleCamera: () => void;
  isScreenSharing: boolean;
  onToggleScreenShare: () => void;
  isHandRaised: boolean;
  onToggleHand: () => void;
  activePanel: "participants" | "chat" | "info" | null;
  onTogglePanel: (panel: "participants" | "chat" | "info") => void;
  participantCount: number;
  unreadChatCount: number;
  onTriggerReaction: (label: string) => void;
  onLeaveMeeting: () => void;
  isRecording?: boolean;
  onToggleRecording?: () => void;
  recordingDurationSeconds?: number;
}

export function MeetingControls({
  isMuted,
  onToggleMic,
  isCameraOff,
  onToggleCamera,
  isScreenSharing,
  onToggleScreenShare,
  isHandRaised,
  onToggleHand,
  activePanel,
  onTogglePanel,
  participantCount,
  unreadChatCount,
  onTriggerReaction,
  onLeaveMeeting,
  isRecording,
  onToggleRecording,
  recordingDurationSeconds,
}: MeetingControlsProps) {
  const [leaveDialogOpen, setLeaveDialogOpen] = React.useState(false);
  const { t, isVietnamese } = useLanguage();

  const quickSignals = isVietnamese
    ? ["Đồng ý", "Vỗ tay", "Hay quá", "Chờ chút"]
    : ["Agreed", "Applause", "Great", "One sec"];

  return (
    <>
      <div className="px-4 sm:px-6 py-3 bg-room border-t border-paper/15 flex items-center justify-between shrink-0 select-none z-20">
        {/* Left Side audio device badge */}
        <div className="hidden lg:flex items-center gap-2 w-56">
          <div className="flex items-center gap-2 px-3 py-2 rounded-sm bg-room-soft border border-paper/15 font-mono text-[11px] uppercase tracking-wider text-paper/75">
            <Volume2 className="w-3.5 h-3.5 text-moss shrink-0" strokeWidth={1.5} />
            <span className="truncate">{isVietnamese ? "Loa mặc định" : "Default Speaker"}</span>
          </div>
        </div>

        {/* Center Tactile Controls Bar */}
        <div className="mx-auto flex items-center justify-center gap-2 sm:gap-2.5 bg-room-soft border border-paper/15 px-3 py-2 rounded-sm shadow-hard-room">
          {/* Microphone */}
          <button
            type="button"
            onClick={onToggleMic}
            title={isMuted ? t.micOn : t.micOff}
            className={`editorial-focus flex items-center justify-center w-10 h-10 sm:w-11 sm:h-11 rounded-sm border transition-colors cursor-pointer ${
              isMuted
                ? "bg-danger text-accent-ink border-ink"
                : "bg-room text-paper border-paper/20 hover:border-paper/45"
            }`}
          >
            {isMuted ? (
              <MicOff className="w-[18px] h-[18px]" strokeWidth={1.5} />
            ) : (
              <Mic className="w-[18px] h-[18px] text-moss" strokeWidth={1.5} />
            )}
          </button>

          {/* Camera */}
          <button
            type="button"
            onClick={onToggleCamera}
            title={isCameraOff ? t.cameraOn : t.cameraOff}
            className={`editorial-focus flex items-center justify-center w-10 h-10 sm:w-11 sm:h-11 rounded-sm border transition-colors cursor-pointer ${
              isCameraOff
                ? "bg-danger text-accent-ink border-ink"
                : "bg-room text-paper border-paper/20 hover:border-paper/45"
            }`}
          >
            {isCameraOff ? (
              <VideoOff className="w-[18px] h-[18px]" strokeWidth={1.5} />
            ) : (
              <Video className="w-[18px] h-[18px] text-paper" strokeWidth={1.5} />
            )}
          </button>

          {/* Screen Share */}
          <button
            type="button"
            onClick={onToggleScreenShare}
            title={isScreenSharing ? t.stopShare : t.shareScreen}
            className={`editorial-focus flex items-center justify-center w-10 h-10 sm:w-11 sm:h-11 rounded-sm border transition-colors cursor-pointer ${
              isScreenSharing
                ? "bg-accent text-accent-ink border-ink"
                : "bg-room text-paper/80 border-paper/20 hover:text-paper hover:border-paper/45"
            }`}
          >
            <Share2 className="w-[18px] h-[18px]" strokeWidth={1.5} />
          </button>

          {/* Raise Hand */}
          <button
            type="button"
            onClick={onToggleHand}
            title={isHandRaised ? t.lowerHand : t.raiseHand}
            className={`editorial-focus flex items-center justify-center w-10 h-10 sm:w-11 sm:h-11 rounded-sm border transition-colors cursor-pointer ${
              isHandRaised
                ? "bg-accent text-accent-ink border-ink"
                : "bg-room text-paper/80 border-paper/20 hover:text-paper hover:border-paper/45"
            }`}
          >
            <Hand className="w-[18px] h-[18px]" strokeWidth={1.5} />
          </button>

          {/* Text Signals Dropdown (no emoji) */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                title={isVietnamese ? "Gửi tín hiệu nhanh" : "Quick signal"}
                className="editorial-focus flex items-center justify-center w-10 h-10 sm:w-11 sm:h-11 rounded-sm bg-room text-paper/80 hover:text-paper border border-paper/20 hover:border-paper/45 transition-colors cursor-pointer"
              >
                <ThumbsUp className="w-[18px] h-[18px]" strokeWidth={1.5} />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              side="top"
              align="center"
              className="bg-room border border-paper/20 p-1.5 flex gap-1 rounded-sm shadow-hard-room"
            >
              {quickSignals.map((sig) => (
                <button
                  type="button"
                  key={sig}
                  onClick={() => onTriggerReaction(sig)}
                  className="px-2.5 py-1.5 rounded-sm hover:bg-room-soft font-mono text-[11px] text-paper transition-colors cursor-pointer"
                >
                  {sig}
                </button>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Recording Control */}
          {onToggleRecording && (
            <button
              type="button"
              onClick={onToggleRecording}
              title={
                isRecording
                  ? isVietnamese
                    ? "Dừng ghi hình & Lưu video"
                    : "Stop Recording & Save"
                  : isVietnamese
                  ? "Bắt đầu ghi hình cuộc họp"
                  : "Start Recording"
              }
              className={`editorial-focus flex items-center gap-2 px-3 h-10 sm:h-11 rounded-sm border font-mono text-xs transition-colors cursor-pointer ${
                isRecording
                  ? "bg-danger text-accent-ink border-ink"
                  : "bg-room text-paper border-paper/20 hover:border-paper/45"
              }`}
            >
              <span
                className={`w-2.5 h-2.5 rounded-full ${
                  isRecording ? "bg-accent-ink animate-led-breathe" : "bg-danger"
                }`}
              />
              <span className="hidden sm:inline">
                {isRecording
                  ? `REC ${Math.floor((recordingDurationSeconds || 0) / 60)
                      .toString()
                      .padStart(2, "0")}:${((recordingDurationSeconds || 0) % 60)
                      .toString()
                      .padStart(2, "0")}`
                  : isVietnamese
                  ? "Ghi hình"
                  : "Record"}
              </span>
            </button>
          )}

          <div className="w-px h-6 bg-paper/15 mx-0.5 hidden sm:block" />

          {/* Leave Call */}
          <button
            type="button"
            onClick={() => setLeaveDialogOpen(true)}
            title={t.leaveRoom}
            className="editorial-focus flex items-center justify-center px-3.5 sm:px-4 h-10 sm:h-11 rounded-sm bg-danger hover:bg-danger/90 text-accent-ink border border-ink font-medium text-xs transition-colors cursor-pointer"
          >
            <PhoneOff className="w-4 h-4 sm:mr-1.5" strokeWidth={1.5} />
            <span className="hidden sm:inline">{isVietnamese ? "Rời phòng" : "Leave"}</span>
          </button>
        </div>

        {/* Right Side Panel Toggles */}
        <div className="hidden sm:flex items-center justify-end gap-2 lg:w-56">
          <button
            type="button"
            onClick={() => onTogglePanel("participants")}
            title={t.participantsPanelTitle}
            className={`editorial-focus relative p-2.5 rounded-sm transition-colors border cursor-pointer ${
              activePanel === "participants"
                ? "bg-accent text-accent-ink border-ink"
                : "bg-room-soft text-paper/80 hover:text-paper border-paper/15"
            }`}
          >
            <Users className="w-[18px] h-[18px]" strokeWidth={1.5} />
            <span className="absolute -top-1.5 -right-1.5 px-1.5 py-0.5 rounded-sm bg-paper text-ink text-[10px] font-mono font-medium border border-ink">
              {participantCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onTogglePanel("chat")}
            title={t.chatPanelTitle}
            className={`editorial-focus relative p-2.5 rounded-sm transition-colors border cursor-pointer ${
              activePanel === "chat"
                ? "bg-accent text-accent-ink border-ink"
                : "bg-room-soft text-paper/80 hover:text-paper border-paper/15"
            }`}
          >
            <MessageSquare className="w-[18px] h-[18px]" strokeWidth={1.5} />
            {unreadChatCount > 0 && activePanel !== "chat" && (
              <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-accent border border-room" />
            )}
          </button>
        </div>
      </div>

      {/* Confirmation Dialog */}
      <Dialog open={leaveDialogOpen} onOpenChange={setLeaveDialogOpen}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle className="font-editorial text-xl font-medium">
              {isVietnamese ? "Rời khỏi phòng họp?" : "Leave Meeting?"}
            </DialogTitle>
            <DialogDescription>{t.confirmLeave}</DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-2 mt-2">
            <Button variant="outline" onClick={() => setLeaveDialogOpen(false)}>
              {isVietnamese ? "Ở lại phòng" : "Stay in Call"}
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                setLeaveDialogOpen(false);
                onLeaveMeeting();
              }}
            >
              {t.leaveRoom}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
