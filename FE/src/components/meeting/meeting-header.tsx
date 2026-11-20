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
    <header className="h-14 px-4 sm:px-6 bg-room border-b border-paper/15 text-paper flex items-center justify-between shrink-0 select-none z-20">
      <div className="flex items-center gap-3 min-w-0">
        <Link
          href="/meetings"
          title={isVietnamese ? "Về bảng giờ họp" : "Back to Timetable"}
          className="editorial-focus p-2 rounded-sm bg-room-soft hover:bg-paper/15 text-paper/75 hover:text-paper transition-colors border border-paper/15 shrink-0"
        >
          <ChevronLeft className="w-4 h-4" strokeWidth={1.5} />
        </Link>

        <div className="min-w-0">
          <div className="flex items-center gap-2.5">
            <h1 className="font-editorial text-sm sm:text-base font-medium text-paper truncate max-w-[160px] sm:max-w-xs md:max-w-md">
              {meetingTitle}
            </h1>
            <span className="hidden sm:inline-flex font-mono uppercase tracking-wider text-[10px] px-2 py-0.5 rounded-sm bg-room-soft text-paper/80 border border-paper/15 shrink-0">
              CHUYẾN {roomId.toUpperCase()}
            </span>
          </div>
          <div className="flex items-center gap-3 font-mono text-[10px] uppercase tracking-wider text-paper/60 mt-0.5">
            <span className="flex items-center gap-1 text-paper/75">
              <ShieldCheck className="w-3 h-3 text-moss" strokeWidth={1.5} />
              {isVietnamese ? "Mã hóa DTLS" : "DTLS Encrypted"}
            </span>

            {stompConnected && (
              <span className="hidden md:flex items-center gap-1.5 text-paper/75">
                <span className="w-1.5 h-1.5 rounded-full bg-moss" />
                {isVietnamese ? "Đang đồng bộ" : "Synced"}
              </span>
            )}
            {isRoomLocked && (
              <span className="flex items-center gap-1 text-accent">
                <Lock className="w-3 h-3" strokeWidth={1.5} />
                {isVietnamese ? "Đã khóa phòng" : "Locked"}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Live Timer Badge */}
      <div className="hidden md:flex items-center gap-2 px-3 py-1 rounded-sm bg-room-soft border border-paper/15 font-mono text-xs tabular-nums">
        <span className="w-2 h-2 rounded-full bg-accent" />
        <span className="text-paper">{formatTimer(durationSeconds)}</span>
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-2">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="editorial-focus flex items-center gap-1.5 px-2.5 py-1.5 rounded-sm bg-room-soft hover:bg-paper/15 border border-paper/15 text-paper font-mono text-xs uppercase tracking-wider transition-colors cursor-pointer"
              title="Đổi ngôn ngữ / Change Language"
            >
              <Globe className="w-3.5 h-3.5 text-paper/70" strokeWidth={1.5} />
              <span>{language === "vi" ? "VI" : "EN"}</span>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            className="w-36 bg-room border border-paper/20 text-paper p-1 rounded-sm shadow-hard-room"
          >
            <DropdownMenuItem
              onClick={() => setLanguage("vi")}
              className="flex items-center justify-between text-xs py-2 px-2.5 cursor-pointer hover:bg-room-soft rounded-sm text-paper"
            >
              <span>Tiếng Việt</span>
              {language === "vi" && <Check className="w-3.5 h-3.5 text-accent" strokeWidth={1.5} />}
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => setLanguage("en")}
              className="flex items-center justify-between text-xs py-2 px-2.5 cursor-pointer hover:bg-room-soft rounded-sm text-paper"
            >
              <span>English</span>
              {language === "en" && <Check className="w-3.5 h-3.5 text-accent" strokeWidth={1.5} />}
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
                : "Switch to Speaker View"
              : isVietnamese
              ? "Chuyển sang chế độ lưới"
              : "Switch to Gallery Grid"
          }
          className="editorial-focus flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-room-soft hover:bg-paper/15 border border-paper/15 text-paper text-xs font-medium transition-colors cursor-pointer"
        >
          {layoutMode === "gallery" ? (
            <>
              <SquareCheck className="w-4 h-4 text-paper/75" strokeWidth={1.5} />
              <span className="hidden sm:inline">{t.speakerMode}</span>
            </>
          ) : (
            <>
              <LayoutGrid className="w-4 h-4 text-paper/75" strokeWidth={1.5} />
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
                  : "Unlock Room"
                : isVietnamese
                ? "Khóa phòng không cho người mới vào"
                : "Lock Room"
            }
            className={`editorial-focus flex items-center gap-1.5 px-2.5 py-1.5 rounded-sm border text-xs font-medium transition-colors cursor-pointer ${
              isRoomLocked
                ? "bg-accent text-accent-ink border-ink shadow-hard-room"
                : "bg-room-soft hover:bg-paper/15 border-paper/15 text-paper"
            }`}
          >
            {isRoomLocked ? (
              <Lock className="w-3.5 h-3.5" strokeWidth={1.5} />
            ) : (
              <Unlock className="w-3.5 h-3.5 text-paper/75" strokeWidth={1.5} />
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
          title={isVietnamese ? "Thông tin cuộc họp" : "Meeting Information"}
          className={`editorial-focus p-2 rounded-sm border transition-colors cursor-pointer ${
            infoOpen
              ? "bg-accent text-accent-ink border-ink shadow-hard-room"
              : "bg-room-soft hover:bg-paper/15 text-paper/80 border-paper/15"
          }`}
        >
          <Info className="w-4 h-4" strokeWidth={1.5} />
        </button>
      </div>
    </header>
  );
}
