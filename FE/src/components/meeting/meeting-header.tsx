"use client";

import * as React from "react";
import Link from "next/link";
import {
  LayoutGrid,
  SquareCheck,
  Info,
  ChevronLeft,
  Globe,
  Check,
  ShieldCheck,
  Lock,
  Unlock,
} from "lucide-react";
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
  canModerate?: boolean;
  isRoomLocked?: boolean;
  onToggleLock?: () => void;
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
  canModerate = false,
  isRoomLocked = false,
  onToggleLock,
}: MeetingHeaderProps) {
  const { language, setLanguage, t, isVietnamese } = useLanguage();

  const formatTimer = (totalSecs: number) => {
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  return (
    <header className="h-14 px-4 sm:px-6 bg-room border-b border-white/10 text-white flex items-center justify-between shrink-0 select-none z-20">
      <div className="flex items-center gap-3 min-w-0">
        <Link
          href="/meetings"
          title={isVietnamese ? "Quay lại danh sách" : "Back to meetings"}
          className="p-2 rounded-lg bg-white/8 hover:bg-white/15 text-white/75 hover:text-white transition-colors shrink-0"
        >
          <ChevronLeft className="w-4 h-4" />
        </Link>

        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="text-sm sm:text-base font-semibold text-white truncate max-w-[160px] sm:max-w-xs md:max-w-md">
              {meetingTitle}
            </h1>
            <span className="hidden sm:inline-flex font-mono text-[11px] px-2 py-0.5 rounded-md bg-white/10 text-white/80 shrink-0">
              {roomId}
            </span>
          </div>
          <div className="flex items-center gap-3 text-[11px] text-white/55 mt-0.5">
            <span className="flex items-center gap-1">
              <ShieldCheck className="w-3 h-3 text-moss" />
              {isVietnamese ? "Mã hóa DTLS" : "DTLS encrypted"}
            </span>

            {stompConnected && (
              <span className="hidden md:flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-moss" />
                {isVietnamese ? "Đã kết nối" : "Connected"}
              </span>
            )}
            {isRoomLocked && (
              <span className="flex items-center gap-1 text-accent">
                <Lock className="w-3 h-3" />
                {isVietnamese ? "Đã khóa phòng" : "Locked"}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Live ON AIR Timer Pill */}
      <div className="hidden md:flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#C76D63]/22 border border-[#D9867C]/40 font-mono text-xs tabular-nums">
        <span className="w-2 h-2 rounded-full bg-[#D9867C] tally-live animate-led-breathe" />
        <span className="text-[#F5D6D2] font-semibold text-[10px] tracking-wider">ON AIR</span>
        <span className="text-white/95 font-medium">{formatTimer(durationSeconds)}</span>
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-2">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/8 hover:bg-white/15 border border-white/10 text-white text-xs font-medium transition-colors cursor-pointer"
              title="Đổi ngôn ngữ / Change Language"
            >
              <Globe className="w-3.5 h-3.5 text-white/70" />
              <span>{language === "vi" ? "VI" : "EN"}</span>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            className="w-36 bg-room-soft border border-white/15 text-white p-1 rounded-xl shadow-xl"
          >
            <DropdownMenuItem
              onClick={() => setLanguage("vi")}
              className="flex items-center justify-between text-xs py-2 px-2.5 cursor-pointer hover:bg-white/10 rounded-lg text-white"
            >
              <span>Tiếng Việt</span>
              {language === "vi" && <Check className="w-3.5 h-3.5 text-accent" />}
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => setLanguage("en")}
              className="flex items-center justify-between text-xs py-2 px-2.5 cursor-pointer hover:bg-white/10 rounded-lg text-white"
            >
              <span>English</span>
              {language === "en" && <Check className="w-3.5 h-3.5 text-accent" />}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <button
          type="button"
          onClick={onToggleLayout}
          title={
            layoutMode === "gallery"
              ? isVietnamese
                ? "Chuyển sang chế độ người nói"
                : "Switch to speaker view"
              : isVietnamese
              ? "Chuyển sang chế độ lưới"
              : "Switch to gallery view"
          }
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/8 hover:bg-white/15 border border-white/10 text-white text-xs font-medium transition-colors cursor-pointer"
        >
          {layoutMode === "gallery" ? (
            <>
              <SquareCheck className="w-4 h-4 text-white/75" />
              <span className="hidden sm:inline">{t.speakerMode}</span>
            </>
          ) : (
            <>
              <LayoutGrid className="w-4 h-4 text-white/75" />
              <span className="hidden sm:inline">{t.galleryMode}</span>
            </>
          )}
        </button>

        {canModerate && onToggleLock && (
          <button
            type="button"
            onClick={onToggleLock}
            title={
              isRoomLocked
                ? isVietnamese
                  ? "Mở khóa phòng"
                  : "Unlock room"
                : isVietnamese
                ? "Khóa phòng không cho người mới vào"
                : "Lock room"
            }
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
              isRoomLocked
                ? "bg-accent text-white border-accent"
                : "bg-white/8 hover:bg-white/15 border-white/10 text-white"
            }`}
          >
            {isRoomLocked ? (
              <Lock className="w-3.5 h-3.5" />
            ) : (
              <Unlock className="w-3.5 h-3.5 text-white/75" />
            )}
            <span className="hidden lg:inline">
              {isRoomLocked
                ? isVietnamese
                  ? "Đã khóa"
                  : "Locked"
                : isVietnamese
                ? "Khóa phòng"
                : "Lock"}
            </span>
          </button>
        )}

        <button
          type="button"
          onClick={onToggleInfo}
          title={isVietnamese ? "Thông tin cuộc họp" : "Meeting information"}
          className={`p-2 rounded-lg border transition-colors cursor-pointer ${
            infoOpen
              ? "bg-accent text-white border-accent"
              : "bg-white/8 hover:bg-white/15 text-white/80 border-white/10"
          }`}
        >
          <Info className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
}
