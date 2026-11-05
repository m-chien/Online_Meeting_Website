"use client";

import * as React from "react";
import Link from "next/link";
import {
  ShieldCheck,
  LayoutGrid,
  SquareCheck,
  Info,
  Radio,
  ChevronLeft,
  Globe,
  Check,
  Wifi,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useLanguage } from "@/lib/i18n";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface MeetingHeaderProps {
  meetingTitle: string;
  roomId: string;
  participantCount?: number;
  durationSeconds: number;
  layoutMode: "gallery" | "speaker";
  onToggleLayout: () => void;
  onToggleInfo: () => void;
  infoOpen: boolean;
  stompConnected?: boolean;
}

export function MeetingHeader({
  meetingTitle,
  roomId,
  durationSeconds,
  layoutMode,
  onToggleLayout,
  onToggleInfo,
  infoOpen,
  stompConnected = true,
}: MeetingHeaderProps) {
  const { language, setLanguage, t, isVietnamese } = useLanguage();

  const formatTimer = (totalSecs: number) => {
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  return (
    <header className="h-14 px-4 bg-[#1B2737] border-b border-white/10 text-white flex items-center justify-between shrink-0 select-none z-20">
      {/* Left: Back to Dashboard & Meeting info */}
      <div className="flex items-center gap-3">
        <Link
          href="/dashboard"
          title={isVietnamese ? "Về bảng điều khiển" : "Back to Dashboard"}
          className="p-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-white/80 hover:text-white transition-colors"
        >
          <ChevronLeft className="w-5 h-5" />
        </Link>

        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xs sm:text-sm font-bold text-white tracking-tight truncate max-w-[160px] sm:max-w-xs md:max-w-md">
              {meetingTitle}
            </h1>
            <Badge
              variant="outline"
              className="hidden sm:inline-flex bg-white/10 text-white/90 border-white/20 text-[10px] font-mono py-0"
            >
              {roomId}
            </Badge>
          </div>
          <div className="flex items-center gap-2 text-[10px] text-white/60">
            <span className="flex items-center gap-1 text-[#739B85]">
              <ShieldCheck className="w-3 h-3" />
              {isVietnamese ? "Mã hóa đầu-cuối DTLS" : "End-to-End Encrypted"}
            </span>

            {stompConnected && (
              <span className="hidden md:flex items-center gap-1 text-[#739B85]">
                <Wifi className="w-3 h-3" />
                STOMP WS
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Center: Live Timer Badge */}
      <div className="hidden md:flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/40 border border-white/10 text-xs">
        <Radio className="w-3.5 h-3.5 text-[#D77F7F] animate-pulse" />
        <span className="font-mono text-white/90">{formatTimer(durationSeconds)}</span>
      </div>

      {/* Right Controls: Language Switcher, Layout mode, Info toggle */}
      <div className="flex items-center gap-2">
        {/* In-Meeting Language Switcher */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              className="flex items-center gap-1 px-2 py-1 rounded-lg bg-white/10 hover:bg-white/15 text-white text-xs font-semibold transition-colors"
              title="Đổi ngôn ngữ / Change Language"
            >
              <Globe className="w-3.5 h-3.5 text-[#D4A477]" />
              <span>{language === "vi" ? "VI" : "EN"}</span>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-36 bg-[#1E2D3E] border border-white/15 text-white p-1 shadow-2xl">
            <DropdownMenuItem
              onClick={() => setLanguage("vi")}
              className="flex items-center justify-between text-xs py-1.5 cursor-pointer font-medium hover:bg-white/10 rounded-lg text-white"
            >
              <span className="flex items-center gap-2">
                <span>🇻🇳</span>
                <span>Tiếng Việt</span>
              </span>
              {language === "vi" && <Check className="w-3.5 h-3.5 text-[#739B85]" />}
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => setLanguage("en")}
              className="flex items-center justify-between text-xs py-1.5 cursor-pointer font-medium hover:bg-white/10 rounded-lg text-white"
            >
              <span className="flex items-center gap-2">
                <span>🇺🇸</span>
                <span>English</span>
              </span>
              {language === "en" && <Check className="w-3.5 h-3.5 text-[#739B85]" />}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Layout Toggle */}
        <button
          onClick={onToggleLayout}
          title={layoutMode === "gallery" ? (isVietnamese ? "Chuyển sang chế độ người nói" : "Switch to Speaker View") : (isVietnamese ? "Chuyển sang chế độ lưới" : "Switch to Gallery Grid")}
          className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-white text-xs font-medium transition-colors"
        >
          {layoutMode === "gallery" ? (
            <>
              <SquareCheck className="w-4 h-4 text-[#D4A477]" />
              <span className="hidden sm:inline">{t.speakerMode}</span>
            </>
          ) : (
            <>
              <LayoutGrid className="w-4 h-4 text-[#739B85]" />
              <span className="hidden sm:inline">{t.galleryMode}</span>
            </>
          )}
        </button>

        {/* Meeting Info Toggle */}
        <button
          onClick={onToggleInfo}
          title={isVietnamese ? "Thông tin cuộc họp" : "Meeting Information"}
          className={`p-2 rounded-lg text-white transition-colors ${
            infoOpen ? "bg-[#293B52] text-white" : "bg-white/10 hover:bg-white/15 text-white/80"
          }`}
        >
          <Info className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
}
