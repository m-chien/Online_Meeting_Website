"use client";

import * as React from "react";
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
  Sun,
  Moon,
} from "lucide-react";
import { useLanguage } from "@/lib/i18n";
import { useAppTheme } from "@/lib/theme";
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
  onMinimize?: () => void;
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
  onMinimize,
}: MeetingHeaderProps) {
  const { language, setLanguage, t, isVietnamese } = useLanguage();
  const { effectiveTheme, togglePaperRoom } = useAppTheme();

  const formatTimer = (totalSecs: number) => {
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  return (
    <header className="h-14 px-4 sm:px-6 bg-paper border-b border-line text-ink flex items-center justify-between shrink-0 select-none z-20">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onMinimize}
          title={
            isVietnamese
              ? "Ra màn hình chính tạm thời (vẫn giữ trạng thái trong cuộc họp)"
              : "Step out temporarily (stay in this meeting)"
          }
          className="p-2 rounded-xl bg-paper-deep/75 hover:bg-paper-deep border border-line text-ink-soft hover:text-ink transition-colors shrink-0 cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="text-sm sm:text-base font-bold text-ink truncate max-w-[160px] sm:max-w-xs md:max-w-md">
              {meetingTitle}
            </h1>
            <span className="hidden sm:inline-flex font-mono text-[11px] font-semibold px-2 py-0.5 rounded-md bg-accent-soft text-accent border border-accent/20 shrink-0">
              {roomId}
            </span>
          </div>
          <div className="flex items-center gap-3 text-[11px] text-ink-soft mt-0.5">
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
              <span className="flex items-center gap-1 text-coral font-medium">
                <Lock className="w-3 h-3" />
                {isVietnamese ? "Đã khóa phòng" : "Locked"}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Live ON AIR Timer Pill */}
      <div className="hidden md:flex items-center gap-2 px-3.5 py-1 rounded-full bg-coral-soft border border-coral/30 font-mono text-xs tabular-nums">
        <span className="w-2 h-2 rounded-full bg-coral tally-live animate-led-breathe" />
        <span className="text-[#A34B42] dark:text-[#E59990] font-bold text-[10px] tracking-wider">
          {isVietnamese ? "ĐANG HỌP" : "ON AIR"}
        </span>
        <span className="text-ink font-semibold">{formatTimer(durationSeconds)}</span>
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={togglePaperRoom}
          title={
            effectiveTheme === "room"
              ? isVietnamese
                ? "Chuyển sang giao diện Sáng"
                : "Switch to Light mode"
              : isVietnamese
              ? "Chuyển sang giao diện Tối"
              : "Switch to Dark mode"
          }
          aria-label="Toggle theme"
          className="p-2 rounded-xl bg-paper-deep/75 hover:bg-paper-deep border border-line text-ink-soft hover:text-ink transition-colors cursor-pointer"
        >
          {effectiveTheme === "room" ? (
            <Sun className="w-4 h-4 text-brass" />
          ) : (
            <Moon className="w-4 h-4 text-ink" />
          )}
        </button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-paper-deep/75 hover:bg-paper-deep border border-line text-ink text-xs font-semibold transition-colors cursor-pointer"
              title="Đổi ngôn ngữ / Change Language"
            >
              <Globe className="w-3.5 h-3.5 text-accent" />
              <span>{language === "vi" ? "VI" : "EN"}</span>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            className="w-36 bg-paper border border-line text-ink p-1 rounded-xl shadow-xl"
          >
            <DropdownMenuItem
              onClick={() => setLanguage("vi")}
              className="flex items-center justify-between text-xs py-2 px-2.5 cursor-pointer hover:bg-paper-deep rounded-lg text-ink"
            >
              <span>Tiếng Việt</span>
              {language === "vi" && <Check className="w-3.5 h-3.5 text-accent" />}
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => setLanguage("en")}
              className="flex items-center justify-between text-xs py-2 px-2.5 cursor-pointer hover:bg-paper-deep rounded-lg text-ink"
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
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-paper-deep/75 hover:bg-paper-deep border border-line text-ink text-xs font-semibold transition-colors cursor-pointer"
        >
          {layoutMode === "gallery" ? (
            <>
              <SquareCheck className="w-4 h-4 text-accent" />
              <span className="hidden sm:inline">{t.speakerMode}</span>
            </>
          ) : (
            <>
              <LayoutGrid className="w-4 h-4 text-accent" />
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
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
              isRoomLocked
                ? "bg-coral text-coral-ink border-coral"
                : "bg-paper-deep/75 hover:bg-paper-deep border-line text-ink"
            }`}
          >
            {isRoomLocked ? (
              <Lock className="w-3.5 h-3.5" />
            ) : (
              <Unlock className="w-3.5 h-3.5 text-ink-soft" />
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
          className={`p-2 rounded-xl border transition-colors cursor-pointer ${
            infoOpen
              ? "bg-accent text-accent-ink border-accent"
              : "bg-paper-deep/75 hover:bg-paper-deep text-ink-soft hover:text-ink border-line"
          }`}
        >
          <Info className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
}
