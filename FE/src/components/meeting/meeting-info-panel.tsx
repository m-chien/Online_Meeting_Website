"use client";

import * as React from "react";
import {
  Info,
  Copy,
  Check,
  Phone,
  ShieldCheck,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useLanguage } from "@/lib/i18n";

interface MeetingInfoPanelProps {
  meetingTitle: string;
  roomId: string;
  passcode?: string;
  onClose: () => void;
}

export function MeetingInfoPanel({
  meetingTitle,
  roomId,
  passcode = "839-201",
  onClose,
}: MeetingInfoPanelProps) {
  const [copiedLink, setCopiedLink] = React.useState(false);
  const [copiedId, setCopiedId] = React.useState(false);
  const { t, isVietnamese } = useLanguage();

  const meetingUrl = typeof window !== "undefined"
    ? `${window.location.origin}/meeting/${roomId}`
    : `https://meetspace.io/meeting/${roomId}`;

  const handleCopyLink = () => {
    navigator.clipboard.writeText(meetingUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleCopyId = () => {
    navigator.clipboard.writeText(roomId);
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 2000);
  };

  return (
    <div className="w-80 sm:w-96 bg-[#1E2D3E] border-l border-white/10 flex flex-col h-full text-white shrink-0 z-20">
      {/* Header */}
      <div className="p-4 border-b border-white/10 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Info className="w-4 h-4 text-[#739B85]" />
          <h3 className="text-sm font-bold">{t.infoPanelTitle}</h3>
        </div>
        <button
          onClick={onClose}
          className="p-1 rounded-lg text-white/60 hover:text-white hover:bg-white/10"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="p-4 space-y-5 flex-1 overflow-y-auto text-xs">
        <div>
          <span className="text-[11px] text-white/50 uppercase tracking-wider block mb-1">
            {t.meetingTopicLabel}
          </span>
          <p className="text-sm font-semibold text-white">{meetingTitle}</p>
        </div>

        {/* Meeting ID */}
        <div>
          <span className="text-[11px] text-white/50 uppercase tracking-wider block mb-1.5">
            {t.meetingInfoCode}
          </span>
          <div className="flex items-center gap-2">
            <Input
              readOnly
              value={roomId}
              className="h-8 bg-white/5 border-white/10 text-white font-mono text-xs"
            />
            <Button
              size="sm"
              variant="outline"
              onClick={handleCopyId}
              className="h-8 bg-white/10 border-white/15 text-white hover:bg-white/20"
              title={t.copyCodeBtn}
            >
              {copiedId ? <Check className="w-3.5 h-3.5 text-[#739B85]" /> : <Copy className="w-3.5 h-3.5" />}
            </Button>
          </div>
        </div>

        {/* Passcode */}
        <div>
          <span className="text-[11px] text-white/50 uppercase tracking-wider block mb-1.5">
            {t.passcodeLabel}
          </span>
          <Input
            readOnly
            value={passcode}
            className="h-8 bg-white/5 border-white/10 text-white font-mono text-xs"
          />
        </div>

        {/* Joining Link */}
        <div>
          <span className="text-[11px] text-white/50 uppercase tracking-wider block mb-1.5">
            {t.meetingInfoLink}
          </span>
          <div className="flex items-center gap-2">
            <Input
              readOnly
              value={meetingUrl}
              className="h-8 bg-white/5 border-white/10 text-white font-mono text-xs"
            />
            <Button
              size="sm"
              variant="outline"
              onClick={handleCopyLink}
              className="h-8 bg-white/10 border-white/15 text-white hover:bg-white/20"
              title={t.copyLinkBtn}
            >
              {copiedLink ? <Check className="w-3.5 h-3.5 text-[#739B85]" /> : <Copy className="w-3.5 h-3.5" />}
            </Button>
          </div>
        </div>

        {/* Security and Encryption Specs */}
        <div className="p-3.5 rounded-xl bg-white/5 border border-white/10 space-y-2">
          <div className="flex items-center gap-2 text-[#739B85] font-semibold">
            <ShieldCheck className="w-4 h-4" />
            <span>{isVietnamese ? "Mã hóa đầu-cuối DTLS-SRTP" : "End-to-End Encryption"}</span>
          </div>
          <p className="text-[11px] text-white/60 leading-relaxed">
            {isVietnamese
              ? "Tất cả các luồng âm thanh, video và màn hình được mã hóa trực tiếp giữa máy khách. Dữ liệu tin nhắn được lưu trữ an toàn trong MongoDB."
              : "All audio, video, and screen streams are encrypted via AES-256 GCM. Keys are generated client-side and never stored on proxy servers."}
          </p>
        </div>

        {/* Dial-in info */}
        <div className="p-3.5 rounded-xl bg-white/5 border border-white/10 space-y-1.5 text-white/70">
          <div className="flex items-center gap-2 text-white font-semibold">
            <Phone className="w-4 h-4 text-[#D4A477]" />
            <span>{isVietnamese ? "Gọi điện thoại tham gia" : "Dial-in by Phone"}</span>
          </div>
          <p className="text-[11px]">+84 (28) 3822-9999 (Việt Nam)</p>
          <p className="text-[11px]">+1 (555) 019-2834 (International)</p>
        </div>
      </div>
    </div>
  );
}
