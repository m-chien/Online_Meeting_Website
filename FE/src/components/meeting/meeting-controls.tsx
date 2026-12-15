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
  onLeaveMeeting: (mode: "self" | "all") => void;
  isHost?: boolean;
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
  isHost = false,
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
      <div className="px-4 sm:px-6 py-3 bg-paper border-t border-line flex items-center justify-between shrink-0 select-none z-20 text-ink">
        {/* Left Audio Indicator */}
        <div className="hidden lg:flex items-center gap-2 w-56">
          <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-paper-deep/75 border border-line text-xs text-ink-soft">
            <Volume2 className="w-3.5 h-3.5 text-moss shrink-0" />
            <span className="truncate font-medium">
              {isVietnamese ? "Loa mặc định" : "Default speaker"}
            </span>
          </div>
        </div>

        {/* Center Call Control Dock */}
        <div className="mx-auto flex items-center justify-center gap-1.5 sm:gap-2 bg-paper-deep/85 border border-line px-3 py-1.5 rounded-full shadow-sm">
          {/* Microphone */}
          <button
            type="button"
            onClick={onToggleMic}
            title={isMuted ? t.micOn : t.micOff}
            className={`flex items-center justify-center w-10 h-10 sm:w-11 sm:h-11 rounded-full transition-all cursor-pointer border ${
              isMuted
                ? "studio-btn-live text-coral-ink border-transparent"
                : "bg-paper border-line text-ink hover:bg-accent-soft hover:text-accent hover:border-accent/30"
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
            className={`flex items-center justify-center w-10 h-10 sm:w-11 sm:h-11 rounded-full transition-all cursor-pointer border ${
              isCameraOff
                ? "studio-btn-live text-coral-ink border-transparent"
                : "bg-paper border-line text-ink hover:bg-accent-soft hover:text-accent hover:border-accent/30"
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
            className={`flex items-center justify-center w-10 h-10 sm:w-11 sm:h-11 rounded-full transition-all cursor-pointer border ${
              isScreenSharing
                ? "bg-accent text-accent-ink border-accent shadow-xs"
                : "bg-paper border-line text-ink hover:bg-accent-soft hover:text-accent hover:border-accent/30"
            }`}
          >
            <Share2 className="w-[18px] h-[18px]" />
          </button>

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
              className={`flex items-center justify-center w-10 h-10 sm:w-11 sm:h-11 rounded-full transition-all cursor-pointer border ${
                isWhiteboardOpen
                  ? "bg-accent text-accent-ink border-accent shadow-xs"
                  : "bg-paper border-line text-ink hover:bg-accent-soft hover:text-accent hover:border-accent/30"
              }`}
            >
              <PenTool className="w-[18px] h-[18px]" />
            </button>
          )}

          {/* Raise Hand */}
          <button
            type="button"
            onClick={onToggleHand}
            title={isHandRaised ? t.lowerHand : t.raiseHand}
            className={`flex items-center justify-center w-10 h-10 sm:w-11 sm:h-11 rounded-full transition-all cursor-pointer border ${
              isHandRaised
                ? "bg-accent text-accent-ink border-accent shadow-xs"
                : "bg-paper border-line text-ink hover:bg-accent-soft hover:text-accent hover:border-accent/30"
            }`}
          >
            <Hand className="w-[18px] h-[18px]" />
          </button>

          {/* Quick Text Signals */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                title={isVietnamese ? "Phản hồi nhanh" : "Quick reactions"}
                className="hidden sm:flex items-center justify-center w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-paper border border-line text-ink hover:bg-accent-soft hover:text-accent hover:border-accent/30 transition-all cursor-pointer"
              >
                <ThumbsUp className="w-[18px] h-[18px]" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              side="top"
              align="center"
              sideOffset={10}
              className="bg-paper border border-line text-ink p-1.5 rounded-xl flex items-center gap-1 shadow-xl"
            >
              {quickSignals.map((sig) => (
                <button
                  key={sig}
                  type="button"
                  onClick={() => onTriggerReaction(sig)}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold text-ink hover:bg-accent-soft hover:text-accent transition-colors cursor-pointer whitespace-nowrap"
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
                    ? "Dừng ghi hình & lưu video"
                    : "Stop recording & save"
                  : isVietnamese
                  ? "Bắt đầu ghi hình cuộc họp"
                  : "Start recording"
              }
              className={`flex items-center gap-2 px-3 sm:px-3.5 h-10 sm:h-11 rounded-full text-xs font-semibold transition-colors cursor-pointer border ${
                isRecording
                  ? "bg-coral text-coral-ink border-coral"
                  : "bg-paper border-line text-ink hover:bg-coral-soft hover:text-[#A34B42]"
              }`}
            >
              <span
                className={`w-2.5 h-2.5 rounded-full ${
                  isRecording ? "bg-current animate-pulse" : "bg-coral"
                }`}
              />
              <span className="hidden md:inline font-mono tabular-nums">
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

          <div className="w-px h-6 bg-line mx-0.5 hidden sm:block" />

          {/* Leave / End Call (Red Button) */}
          <button
            type="button"
            onClick={() => setLeaveDialogOpen(true)}
            title={
              isHost
                ? isVietnamese
                  ? "Rời phòng hoặc kết thúc cuộc họp"
                  : "Leave or end meeting"
                : t.leaveRoom
            }
            className="flex items-center justify-center px-3.5 sm:px-4 h-10 sm:h-11 rounded-full studio-btn-live text-coral-ink font-semibold text-xs transition-all cursor-pointer"
          >
            <PhoneOff className="w-4 h-4 sm:mr-1.5" />
            <span className="hidden sm:inline">
              {isVietnamese ? "Rời phòng" : "Leave"}
            </span>
          </button>
        </div>

        {/* Right Side Panel Toggles */}
        <div className="flex items-center justify-end gap-1.5 sm:gap-2 lg:w-56">
          <button
            type="button"
            onClick={() => onTogglePanel("polls")}
            title={isVietnamese ? "Bình chọn nhanh" : "Live polls"}
            className={`relative p-2.5 rounded-full border transition-colors cursor-pointer ${
              activePanel === "polls"
                ? "bg-accent text-accent-ink border-accent"
                : "bg-paper-deep/75 border-line text-ink-soft hover:bg-accent-soft hover:text-accent"
            }`}
          >
            <BarChart3 className="w-[18px] h-[18px]" />
            {activePollsCount > 0 && activePanel !== "polls" && (
              <span className="absolute -top-1 -right-1 px-1.5 py-0.5 rounded-full bg-coral text-coral-ink text-[10px] font-bold tabular-nums">
                {activePollsCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => onTogglePanel("participants")}
            title={t.participantsPanelTitle}
            className={`relative hidden sm:inline-flex p-2.5 rounded-full border transition-colors cursor-pointer ${
              activePanel === "participants"
                ? "bg-accent text-accent-ink border-accent"
                : "bg-paper-deep/75 border-line text-ink-soft hover:bg-accent-soft hover:text-accent"
            }`}
          >
            <Users className="w-[18px] h-[18px]" />
            <span className="absolute -top-1 -right-1 px-1.5 py-0.5 rounded-full bg-ink text-paper text-[10px] font-bold tabular-nums">
              {participantCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onTogglePanel("chat")}
            title={t.chatPanelTitle}
            className={`relative p-2.5 rounded-full border transition-colors cursor-pointer ${
              activePanel === "chat"
                ? "bg-accent text-accent-ink border-accent"
                : "bg-paper-deep/75 border-line text-ink-soft hover:bg-accent-soft hover:text-accent"
            }`}
          >
            <MessageSquare className="w-[18px] h-[18px]" />
            {unreadChatCount > 0 && activePanel !== "chat" && (
              <span className="absolute top-0 right-0 w-2.5 h-2.5 rounded-full bg-coral border-2 border-paper" />
            )}
          </button>
        </div>
      </div>

      {/* Confirmation Dialog: Leave only self vs End for everyone */}
      <Dialog open={leaveDialogOpen} onOpenChange={setLeaveDialogOpen}>
        <DialogContent className="sm:max-w-[440px]">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold">
              {isHost
                ? isVietnamese
                  ? "Bạn muốn rời khỏi hay kết thúc cuộc họp?"
                  : "Leave or end this meeting?"
                : isVietnamese
                ? "Rời khỏi phòng họp?"
                : "Leave meeting?"}
            </DialogTitle>
            <DialogDescription>
              {isHost
                ? isVietnamese
                  ? "Chọn chỉ thoát một mình (cuộc họp vẫn tiếp tục nếu còn thành viên khác) hoặc đóng phòng hoàn toàn cho tất cả mọi người."
                  : "Choose to leave by yourself (room stays open if others remain) or close the meeting for everyone."
                : isVietnamese
                ? "Chỉ mình bạn thoát khỏi cuộc họp. Nếu không còn ai trong phòng, phòng họp sẽ tự động đóng."
                : "Only you will leave the call. If nobody else remains, the room closes automatically."}
            </DialogDescription>
          </DialogHeader>

          {isHost ? (
            <div className="space-y-2.5 pt-2">
              <Button
                type="button"
                variant="destructive"
                onClick={() => {
                  setLeaveDialogOpen(false);
                  onLeaveMeeting("all");
                }}
                className="w-full h-auto py-3 px-4 flex flex-col items-start text-left gap-0.5"
              >
                <span className="text-xs font-bold">
                  {isVietnamese ? "Kết thúc cho tất cả mọi người" : "End meeting for everyone"}
                </span>
                <span className="text-[11px] font-normal opacity-85">
                  {isVietnamese
                    ? "Đóng phòng họp ngay lập tức và đưa toàn bộ thành viên ra ngoài."
                    : "Immediately closes the room and disconnects all participants."}
                </span>
              </Button>

              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setLeaveDialogOpen(false);
                  onLeaveMeeting("self");
                }}
                className="w-full h-auto py-3 px-4 flex flex-col items-start text-left gap-0.5"
              >
                <span className="text-xs font-bold text-ink">
                  {isVietnamese ? "Chỉ rời khỏi cuộc họp (mình bạn)" : "Leave meeting (just me)"}
                </span>
                <span className="text-[11px] font-normal text-ink-soft">
                  {isVietnamese
                    ? "Phòng vẫn mở cho người khác; nếu phòng trống sẽ tự động đóng."
                    : "Room stays open if others remain; auto-closes if empty."}
                </span>
              </Button>

              <div className="pt-1 flex justify-end">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setLeaveDialogOpen(false)}
                  className="text-xs"
                >
                  {isVietnamese ? "Ở lại phòng" : "Stay in call"}
                </Button>
              </div>
            </div>
          ) : (
            <DialogFooter className="gap-2 mt-2">
              <Button variant="outline" onClick={() => setLeaveDialogOpen(false)}>
                {isVietnamese ? "Ở lại phòng" : "Stay in call"}
              </Button>
              <Button
                variant="destructive"
                onClick={() => {
                  setLeaveDialogOpen(false);
                  onLeaveMeeting("self");
                }}
              >
                {t.leaveRoom}
              </Button>
            </DialogFooter>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
