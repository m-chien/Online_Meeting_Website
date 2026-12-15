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
  PenTool,
  BarChart3,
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
  isWhiteboardOpen?: boolean;
  onToggleWhiteboard?: () => void;
  isHandRaised: boolean;
  onToggleHand: () => void;
  activePanel: "participants" | "chat" | "polls" | "info" | null;
  onTogglePanel: (panel: "participants" | "chat" | "polls" | "info") => void;
  participantCount: number;
  unreadChatCount: number;
  activePollsCount?: number;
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
  isWhiteboardOpen = false,
  onToggleWhiteboard,
  isHandRaised,
  onToggleHand,
  activePanel,
  onTogglePanel,
  participantCount,
  unreadChatCount,
  activePollsCount = 0,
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
      <div className="px-4 sm:px-6 py-3 bg-room border-t border-white/10 flex items-center justify-between shrink-0 select-none z-20">
        {/* Left Audio Indicator */}
        <div className="hidden lg:flex items-center gap-2 w-56">
          <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-white/6 border border-white/10 text-xs text-white/70">
            <Volume2 className="w-3.5 h-3.5 text-moss shrink-0" />
            <span className="truncate">{isVietnamese ? "Loa mặc định" : "Default speaker"}</span>
          </div>
        </div>

        {/* Center Call Control Dock */}
        <div className="mx-auto flex items-center justify-center gap-2 sm:gap-2.5 bg-room-soft/95 backdrop-blur-md border border-white/15 px-3.5 py-2 rounded-full shadow-[0_14px_38px_-8px_rgba(0,0,0,0.7)]">
          {/* Microphone */}
          <button
            type="button"
            onClick={onToggleMic}
            title={isMuted ? t.micOn : t.micOff}
            className={`flex items-center justify-center w-10 h-10 sm:w-11 sm:h-11 rounded-full transition-all cursor-pointer ${
              isMuted
                ? "studio-btn-live text-white"
                : "bg-white/12 text-white hover:bg-white/22"
            }`}
          >
            {isMuted ? (
              <MicOff className="w-[18px] h-[18px]" />
            ) : (
              <Mic className="w-[18px] h-[18px]" />
            )}
          </button>

          {/* Camera */}
          <button
            type="button"
            onClick={onToggleCamera}
            title={isCameraOff ? t.cameraOn : t.cameraOff}
            className={`flex items-center justify-center w-10 h-10 sm:w-11 sm:h-11 rounded-full transition-all cursor-pointer ${
              isCameraOff
                ? "studio-btn-live text-white"
                : "bg-white/12 text-white hover:bg-white/22"
            }`}
          >
            {isCameraOff ? (
              <VideoOff className="w-[18px] h-[18px]" />
            ) : (
              <Video className="w-[18px] h-[18px]" />
            )}
          </button>

          {/* Screen Share */}
          <button
            type="button"
            onClick={onToggleScreenShare}
            title={isScreenSharing ? t.stopShare : t.shareScreen}
            className={`flex items-center justify-center w-10 h-10 sm:w-11 sm:h-11 rounded-full transition-colors cursor-pointer ${
              isScreenSharing
                ? "bg-accent text-white"
                : "bg-white/10 text-white/85 hover:bg-white/20 hover:text-white"
            }`}
          >
            <Share2 className="w-[18px] h-[18px]" />
          </button>

          {/* Raise Hand */}
          <button
            type="button"
            onClick={onToggleHand}
            title={isHandRaised ? t.lowerHand : t.raiseHand}
            className={`flex items-center justify-center w-10 h-10 sm:w-11 sm:h-11 rounded-full transition-colors cursor-pointer ${
              isHandRaised
                ? "bg-accent text-white"
                : "bg-white/10 text-white/85 hover:bg-white/20 hover:text-white"
            }`}
          >
            <Hand className="w-[18px] h-[18px]" />
          </button>

          {/* Quick Reactions */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                title={isVietnamese ? "Phản hồi nhanh" : "Quick reactions"}
                className="flex items-center justify-center w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-white/10 text-white/85 hover:bg-white/20 hover:text-white transition-colors cursor-pointer"
              >
                <ThumbsUp className="w-[18px] h-[18px]" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              side="top"
              align="center"
              className="bg-room-soft border border-white/15 p-1.5 flex gap-1 rounded-xl shadow-xl"
            >
              {quickSignals.map((sig) => (
                <button
                  type="button"
                  key={sig}
                  onClick={() => onTriggerReaction(sig)}
                  className="px-2.5 py-1.5 rounded-lg hover:bg-white/10 text-xs text-white transition-colors cursor-pointer"
                >
                  {sig}
                </button>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Collaborative Whiteboard */}
          {onToggleWhiteboard && (
            <button
              type="button"
              onClick={onToggleWhiteboard}
              title={
                isWhiteboardOpen
                  ? isVietnamese
                    ? "Đóng bảng trắng (về lưới camera)"
                    : "Close whiteboard"
                  : isVietnamese
                  ? "Mở bảng trắng cộng tác"
                  : "Open collaborative whiteboard"
              }
              className={`flex items-center justify-center w-10 h-10 sm:w-11 sm:h-11 rounded-full transition-all cursor-pointer ${
                isWhiteboardOpen
                  ? "bg-[#73B39F] text-[#131C19] shadow-sm"
                  : "bg-white/12 text-white hover:bg-white/22"
              }`}
            >
              <PenTool className="w-[18px] h-[18px]" />
            </button>
          )}

          {/* Recording Control */}
          {onToggleRecording && (
            <button
              type="button"
              onClick={onToggleRecording}
              title={
                isRecording
                  ? isVietnamese
                    ? "Dừng ghi hình & lưu video"
                    : "Stop recording & save"
                  : isVietnamese
                  ? "Bắt đầu ghi hình cuộc họp"
                  : "Start recording"
              }
              className={`flex items-center gap-2 px-3.5 h-10 sm:h-11 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                isRecording
                  ? "bg-danger text-white"
                  : "bg-white/10 text-white hover:bg-white/20"
              }`}
            >
              <span
                className={`w-2.5 h-2.5 rounded-full ${
                  isRecording ? "bg-white animate-pulse" : "bg-danger"
                }`}
              />
              <span className="hidden sm:inline font-mono tabular-nums">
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

          <div className="w-px h-6 bg-white/15 mx-0.5 hidden sm:block" />

          {/* Leave Call */}
          <button
            type="button"
            onClick={() => setLeaveDialogOpen(true)}
            title={t.leaveRoom}
            className="flex items-center justify-center px-4 h-10 sm:h-11 rounded-full studio-btn-live text-white font-semibold text-xs transition-all cursor-pointer"
          >
            <PhoneOff className="w-4 h-4 sm:mr-1.5" />
            <span className="hidden sm:inline">{isVietnamese ? "Rời phòng" : "Leave"}</span>
          </button>
        </div>

        {/* Right Side Panel Toggles */}
        <div className="flex items-center justify-end gap-1.5 sm:gap-2 lg:w-56">
          <button
            type="button"
            onClick={() => onTogglePanel("polls")}
            title={isVietnamese ? "Bình chọn nhanh" : "Live polls"}
            className={`relative p-2.5 rounded-full transition-colors cursor-pointer ${
              activePanel === "polls"
                ? "bg-[#73B39F] text-[#131C19]"
                : "bg-white/10 text-white/80 hover:bg-white/20 hover:text-white"
            }`}
          >
            <BarChart3 className="w-[18px] h-[18px]" />
            {activePollsCount > 0 && activePanel !== "polls" && (
              <span className="absolute -top-1 -right-1 px-1.5 py-0.5 rounded-full bg-[#C76D63] text-white text-[10px] font-semibold tabular-nums">
                {activePollsCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => onTogglePanel("participants")}
            title={t.participantsPanelTitle}
            className={`relative hidden sm:inline-flex p-2.5 rounded-full transition-colors cursor-pointer ${
              activePanel === "participants"
                ? "bg-[#73B39F] text-[#131C19]"
                : "bg-white/10 text-white/80 hover:bg-white/20 hover:text-white"
            }`}
          >
            <Users className="w-[18px] h-[18px]" />
            <span className="absolute -top-1 -right-1 px-1.5 py-0.5 rounded-full bg-white text-[#111827] text-[10px] font-semibold tabular-nums">
              {participantCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onTogglePanel("chat")}
            title={t.chatPanelTitle}
            className={`relative p-2.5 rounded-full transition-colors cursor-pointer ${
              activePanel === "chat"
                ? "bg-[#73B39F] text-[#131C19]"
                : "bg-white/10 text-white/80 hover:bg-white/20 hover:text-white"
            }`}
          >
            <MessageSquare className="w-[18px] h-[18px]" />
            {unreadChatCount > 0 && activePanel !== "chat" && (
              <span className="absolute top-0 right-0 w-2.5 h-2.5 rounded-full bg-[#D9867C] border-2 border-room" />
            )}
          </button>
        </div>
      </div>

      {/* Confirmation Dialog */}
      <Dialog open={leaveDialogOpen} onOpenChange={setLeaveDialogOpen}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold">
              {isVietnamese ? "Rời khỏi phòng họp?" : "Leave meeting?"}
            </DialogTitle>
            <DialogDescription>{t.confirmLeave}</DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 mt-2">
            <Button variant="outline" onClick={() => setLeaveDialogOpen(false)}>
              {isVietnamese ? "Ở lại phòng" : "Stay in call"}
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
