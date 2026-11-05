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
  Smile,
  Hand,
  PhoneOff,
  Volume2,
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
  onTriggerReaction: (emoji: string) => void;
  onLeaveMeeting: () => void;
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
}: MeetingControlsProps) {
  const [leaveDialogOpen, setLeaveDialogOpen] = React.useState(false);
  const { t, isVietnamese } = useLanguage();

  const emojis = ["👍", "👏", "❤️", "🎉", "🔥", "😂"];

  return (
    <>
      <div className="h-18 px-4 sm:px-6 bg-[#1B2737] border-t border-white/10 flex items-center justify-between shrink-0 select-none z-20">
        {/* Left Side audio/video device quick info */}
        <div className="hidden md:flex items-center gap-3 w-52">
          <div className="flex items-center gap-2 text-xs text-white/70">
            <Volume2 className="w-4 h-4 text-[#739B85]" />
            <span className="truncate">{isVietnamese ? "Loa / Thiết bị phát mặc định" : "Default Speaker (Realtek)"}</span>
          </div>
        </div>

        {/* Center Main Action Controls */}
        <div className="flex items-center justify-center gap-2 sm:gap-3 flex-1 max-w-xl">
          {/* Microphone */}
          <button
            onClick={onToggleMic}
            title={isMuted ? t.micOn : t.micOff}
            className={`flex flex-col items-center justify-center w-11 h-11 sm:w-12 sm:h-12 rounded-2xl transition-all shadow-md ${
              isMuted
                ? "bg-[#D77F7F] text-white hover:bg-[#C86E6E]"
                : "bg-white/10 text-white hover:bg-white/20"
            }`}
          >
            {isMuted ? (
              <MicOff className="w-5 h-5" />
            ) : (
              <Mic className="w-5 h-5 text-[#739B85]" />
            )}
          </button>

          {/* Camera */}
          <button
            onClick={onToggleCamera}
            title={isCameraOff ? t.cameraOn : t.cameraOff}
            className={`flex flex-col items-center justify-center w-11 h-11 sm:w-12 sm:h-12 rounded-2xl transition-all shadow-md ${
              isCameraOff
                ? "bg-[#D77F7F] text-white hover:bg-[#C86E6E]"
                : "bg-white/10 text-white hover:bg-white/20"
            }`}
          >
            {isCameraOff ? (
              <VideoOff className="w-5 h-5" />
            ) : (
              <Video className="w-5 h-5 text-white" />
            )}
          </button>

          {/* Screen Share */}
          <button
            onClick={onToggleScreenShare}
            title={isScreenSharing ? t.stopShare : t.shareScreen}
            className={`flex flex-col items-center justify-center w-11 h-11 sm:w-12 sm:h-12 rounded-2xl transition-all shadow-md ${
              isScreenSharing
                ? "bg-[#739B85] text-white"
                : "bg-white/10 text-white hover:bg-white/20"
            }`}
          >
            <Share2 className="w-5 h-5" />
          </button>

          {/* Raise Hand */}
          <button
            onClick={onToggleHand}
            title={isHandRaised ? t.lowerHand : t.raiseHand}
            className={`flex flex-col items-center justify-center w-11 h-11 sm:w-12 sm:h-12 rounded-2xl transition-all shadow-md ${
              isHandRaised
                ? "bg-[#D4A477] text-white animate-bounce"
                : "bg-white/10 text-white hover:bg-white/20"
            }`}
          >
            <Hand className="w-5 h-5" />
          </button>

          {/* Emoji Reactions Dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                title={isVietnamese ? "Thả biểu cảm" : "Send Reaction"}
                className="flex flex-col items-center justify-center w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-white/10 text-white hover:bg-white/20 transition-all shadow-md"
              >
                <Smile className="w-5 h-5" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              side="top"
              align="center"
              className="bg-[#1B2737] border-white/15 p-2 flex gap-1 shadow-2xl"
            >
              {emojis.map((emoji) => (
                <button
                  key={emoji}
                  onClick={() => onTriggerReaction(emoji)}
                  className="w-9 h-9 rounded-xl hover:bg-white/15 flex items-center justify-center text-lg hover:scale-125 transition-transform"
                >
                  {emoji}
                </button>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Leave Call (Distinct Red) */}
          <button
            onClick={() => setLeaveDialogOpen(true)}
            title={t.leaveRoom}
            className="flex items-center justify-center px-4 sm:px-5 h-11 sm:h-12 rounded-2xl bg-[#D77F7F] hover:bg-[#C86E6E] text-white font-semibold text-xs shadow-lg transition-all ml-1 sm:ml-2"
          >
            <PhoneOff className="w-4 h-4 sm:mr-1.5" />
            <span className="hidden sm:inline">{isVietnamese ? "Rời phòng" : "Leave"}</span>
          </button>
        </div>

        {/* Right Side Panel Toggles */}
        <div className="flex items-center justify-end gap-2 w-auto md:w-52">
          {/* Participants Toggle */}
          <button
            onClick={() => onTogglePanel("participants")}
            title={t.participantsPanelTitle}
            className={`relative p-2.5 rounded-xl transition-all ${
              activePanel === "participants"
                ? "bg-[#293B52] text-white ring-1 ring-white/20"
                : "bg-white/10 text-white/80 hover:bg-white/20 hover:text-white"
            }`}
          >
            <Users className="w-5 h-5" />
            <span className="absolute -top-1 -right-1 px-1.5 py-0.2 rounded-full bg-[#293B52] text-[10px] font-mono border border-white/20">
              {participantCount}
            </span>
          </button>

          {/* Chat Toggle */}
          <button
            onClick={() => onTogglePanel("chat")}
            title={t.chatPanelTitle}
            className={`relative p-2.5 rounded-xl transition-all ${
              activePanel === "chat"
                ? "bg-[#293B52] text-white ring-1 ring-white/20"
                : "bg-white/10 text-white/80 hover:bg-white/20 hover:text-white"
            }`}
          >
            <MessageSquare className="w-5 h-5" />
            {unreadChatCount > 0 && activePanel !== "chat" && (
              <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-[#D77F7F] ring-2 ring-[#1B2737]" />
            )}
          </button>
        </div>
      </div>

      {/* Confirmation Dialog for Leaving Meeting */}
      <Dialog open={leaveDialogOpen} onOpenChange={setLeaveDialogOpen}>
        <DialogContent className="sm:max-w-[400px] border-[#E5E9EE]">
          <DialogHeader>
            <DialogTitle className="text-lg">{isVietnamese ? "Rời khỏi cuộc họp?" : "Leave Meeting?"}</DialogTitle>
            <DialogDescription>
              {t.confirmLeave}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0 mt-2">
            <Button variant="ghost" onClick={() => setLeaveDialogOpen(false)}>
              {isVietnamese ? "Ở lại phòng" : "Stay in Call"}
            </Button>
            <Button
              onClick={() => {
                setLeaveDialogOpen(false);
                onLeaveMeeting();
              }}
              className="bg-[#D77F7F] text-white hover:bg-[#C86E6E]"
            >
              {t.leaveRoom}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
