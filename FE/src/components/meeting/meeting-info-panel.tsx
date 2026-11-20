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
    <aside className="w-80 sm:w-96 bg-room-soft border-l border-paper/15 flex flex-col h-full text-paper shrink-0 z-20">
      <div className="p-4 border-b border-paper/15 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Info className="w-4 h-4 text-accent" strokeWidth={1.5} />
          <h3 className="text-sm font-semibold">{t.infoPanelTitle}</h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng thông tin"
          className="editorial-focus p-1.5 rounded-sm text-paper/65 hover:text-paper hover:bg-room transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" strokeWidth={1.5} />
        </button>
      </div>

      <div className="p-4 space-y-5 flex-1 overflow-y-auto text-xs">
        <div>
          <span className="font-mono text-[10px] text-paper/60 uppercase tracking-wider block mb-1">
            {t.meetingTopicLabel}
          </span>
          <p className="font-editorial text-lg font-medium text-paper">{meetingTitle}</p>
        </div>

        <div>
          <span className="font-mono text-[10px] text-paper/60 uppercase tracking-wider block mb-1.5">
            {t.meetingInfoCode}
          </span>
          <div className="flex items-center gap-2">
            <Input
              readOnly
              value={roomId}
              className="h-9 bg-room border-paper/20 text-paper font-mono text-xs"
            />
            <Button
              size="sm"
              variant="outline"
              onClick={handleCopyId}
              className="h-9 bg-room border-paper/20 text-paper hover:bg-room-soft shadow-none"
              title={t.copyCodeBtn}
            >
              {copiedId ? (
                <Check className="w-3.5 h-3.5 text-moss" strokeWidth={1.5} />
              ) : (
                <Copy className="w-3.5 h-3.5" strokeWidth={1.5} />
              )}
            </Button>
          </div>
        </div>

        <div>
          <span className="font-mono text-[10px] text-paper/60 uppercase tracking-wider block mb-1.5">
            {t.passcodeLabel}
          </span>
          <Input
            readOnly
            value={passcode}
            className="h-9 bg-room border-paper/20 text-paper font-mono text-xs"
          />
        </div>

        <div>
          <span className="font-mono text-[10px] text-paper/60 uppercase tracking-wider block mb-1.5">
            {t.meetingInfoLink}
          </span>
          <div className="flex items-center gap-2">
            <Input
              readOnly
              value={meetingUrl}
              className="h-9 bg-room border-paper/20 text-paper font-mono text-xs"
            />
            <Button
              size="sm"
              variant="outline"
              onClick={handleCopyLink}
              className="h-9 bg-room border-paper/20 text-paper hover:bg-room-soft shadow-none"
              title={t.copyLinkBtn}
            >
              {copiedLink ? (
                <Check className="w-3.5 h-3.5 text-moss" strokeWidth={1.5} />
              ) : (
                <Copy className="w-3.5 h-3.5" strokeWidth={1.5} />
              )}
            </Button>
          </div>
        </div>

        <div className="p-4 rounded-sm bg-room border border-paper/15 space-y-2">
          <div className="flex items-center gap-2 text-moss font-medium">
            <ShieldCheck className="w-4 h-4" strokeWidth={1.5} />
            <span>{isVietnamese ? "Mã hóa đầu-cuối DTLS-SRTP" : "End-to-End Encryption"}</span>
          </div>
          <p className="text-[11px] text-paper/70 leading-relaxed">
            {isVietnamese
              ? "Tất cả luồng âm thanh, video và chia sẻ màn hình được mã hóa trực tiếp giữa các thiết bị trong phòng."
              : "All audio, video, and screen streams are encrypted directly between participants."}
          </p>
          <div className="pt-2 border-t border-paper/10 flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase tracking-wider text-paper/75">
            <span className="px-2 py-0.5 rounded-sm bg-room-soft border border-paper/15">
              {transportProvider === "LIVEKIT" ? "SFU: LiveKit" : "WebRTC P2P + STUN/TURN"}
            </span>
            {isRoomLocked && (
              <span className="px-2 py-0.5 rounded-sm bg-accent/20 text-accent border border-accent/50">
                {isVietnamese ? "Phòng đang khóa" : "Room Locked"}
              </span>
            )}
          </div>
        </div>
      </div>
    </aside>
  );
}
