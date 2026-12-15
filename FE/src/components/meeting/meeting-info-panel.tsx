"use client";

import * as React from "react";
import { Info, Copy, Check, ShieldCheck, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useLanguage } from "@/lib/i18n";

interface MeetingInfoPanelProps {
  meetingTitle: string;
  roomId: string;
  passcode?: string;
  isRoomLocked?: boolean;
  transportProvider?: string;
  onClose: () => void;
}

export function MeetingInfoPanel({
  meetingTitle,
  roomId,
  passcode = "839-201",
  isRoomLocked = false,
  transportProvider = "WEBRTC_MESH",
  onClose,
}: MeetingInfoPanelProps) {
  const [copiedLink, setCopiedLink] = React.useState(false);
  const [copiedId, setCopiedId] = React.useState(false);
  const { t, isVietnamese } = useLanguage();

  const meetingUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/meeting/${roomId}`
      : `/meeting/${roomId}`;

  const handleCopyLink = () => {
    navigator.clipboard.writeText(meetingUrl);
    setCopiedLink(true);
    window.setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleCopyId = () => {
    navigator.clipboard.writeText(roomId);
    setCopiedId(true);
    window.setTimeout(() => setCopiedId(false), 2000);
  };

  return (
    <aside className="w-80 sm:w-96 bg-paper border-l border-line flex flex-col h-full text-ink shrink-0 z-20">
      <div className="p-4 border-b border-line flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Info className="w-4 h-4 text-accent" />
          <h3 className="text-sm font-bold text-ink">{t.infoPanelTitle}</h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng thông tin"
          className="p-1.5 rounded-lg text-ink-soft hover:text-ink hover:bg-paper-deep transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="p-4 space-y-5 flex-1 overflow-y-auto text-xs">
        <div>
          <span className="text-xs text-ink-soft block mb-1">
            {t.meetingTopicLabel}
          </span>
          <p className="text-base font-bold text-ink">{meetingTitle}</p>
        </div>

        <div className="space-y-1.5">
          <span className="text-xs text-ink-soft block">
            {t.meetingInfoCode}
          </span>
          <div className="flex items-center gap-2">
            <Input
              readOnly
              value={roomId}
              className="h-9 font-mono text-xs"
            />
            <Button
              size="sm"
              variant="outline"
              onClick={handleCopyId}
              className="h-9"
              title={t.copyCodeBtn}
            >
              {copiedId ? (
                <Check className="w-3.5 h-3.5 text-moss" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
            </Button>
          </div>
        </div>

        <div className="space-y-1.5">
          <span className="text-xs text-ink-soft block">
            {t.passcodeLabel}
          </span>
          <Input
            readOnly
            value={passcode}
            className="h-9 font-mono text-xs"
          />
        </div>

        <div className="space-y-1.5">
          <span className="text-xs text-ink-soft block">
            {t.meetingInfoLink}
          </span>
          <div className="flex items-center gap-2">
            <Input
              readOnly
              value={meetingUrl}
              className="h-9 font-mono text-xs"
            />
            <Button
              size="sm"
              variant="outline"
              onClick={handleCopyLink}
              className="h-9"
              title={t.copyLinkBtn}
            >
              {copiedLink ? (
                <Check className="w-3.5 h-3.5 text-moss" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
            </Button>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-paper-deep/65 border border-line space-y-2.5">
          <div className="flex items-center gap-2 text-accent font-semibold">
            <ShieldCheck className="w-4 h-4" />
            <span>{isVietnamese ? "Mã hóa đầu-cuối DTLS-SRTP" : "End-to-end encryption"}</span>
          </div>
          <p className="text-xs text-ink-soft leading-relaxed">
            {isVietnamese
              ? "Tất cả luồng âm thanh, video và chia sẻ màn hình được mã hóa trực tiếp giữa các thiết bị trong phòng."
              : "All audio, video, and screen streams are encrypted directly between participants."}
          </p>
          <div className="pt-2 border-t border-line flex flex-wrap items-center gap-2 text-[11px] text-ink-soft">
            <span className="px-2 py-0.5 rounded-md bg-paper border border-line font-mono">
              {transportProvider === "LIVEKIT" ? "SFU: LiveKit" : "WebRTC P2P + STUN/TURN"}
            </span>
            {isRoomLocked && (
              <span className="px-2 py-0.5 rounded-md bg-coral-soft text-[#A34B42] dark:text-[#E59990] font-semibold">
                {isVietnamese ? "Phòng đang khóa" : "Room locked"}
              </span>
            )}
          </div>
        </div>
      </div>
    </aside>
  );
}
