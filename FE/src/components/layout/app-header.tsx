"use client";

import * as React from "react";
import {
  Search,
  Plus,
  LogIn,
  Menu,
  Globe,
  Check,
  Sun,
  Moon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { MeetSpaceLogo } from "@/components/ui/brand-icons";
import { CreateMeetingDialog } from "@/components/shared/create-meeting-dialog";
import { JoinMeetingDialog } from "@/components/shared/join-meeting-dialog";
import { useLanguage } from "@/lib/i18n";
import { useAppTheme } from "@/lib/theme";
import { useActiveMeeting } from "@/lib/active-meeting";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface AppHeaderProps {
  onToggleMobileMenu?: () => void;
  title?: string;
  subtitle?: string;
}

export function AppHeader({
  onToggleMobileMenu,
  title,
  subtitle,
}: AppHeaderProps) {
  const [createOpen, setCreateOpen] = React.useState(false);
  const [joinOpen, setJoinOpen] = React.useState(false);
  const { language, setLanguage, t, isVietnamese } = useLanguage();
  const { effectiveTheme, togglePaperRoom } = useAppTheme();
  const { isBlockedFromAction, notifyBlocked } = useActiveMeeting();

  const handleOpenJoin = () => {
    if (isBlockedFromAction()) {
      notifyBlocked(isVietnamese);
      return;
    }
    setJoinOpen(true);
  };

  const handleOpenCreate = () => {
    if (isBlockedFromAction()) {
      notifyBlocked(isVietnamese);
      return;
    }
    setCreateOpen(true);
  };

  const openCommandPalette = () => {
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("meetspace:open-command-palette"));
    }
  };

  return (
    <>
      <header className="sticky top-0 z-20 flex items-center justify-between h-16 px-4 md:px-6 bg-paper/80 backdrop-blur-md border-b border-line shadow-[0_1px_12px_-4px_rgba(15,23,42,0.06)]">
        {/* Left: Mobile menu button & Search */}
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <button
            type="button"
            onClick={onToggleMobileMenu}
            className="md:hidden p-2 rounded-xl text-ink-soft hover:text-ink hover:bg-paper-deep transition-colors cursor-pointer"
            aria-label="Mở thanh điều hướng"
          >
            <Menu className="w-5 h-5" strokeWidth={1.75} />
          </button>

          <div className="flex md:hidden items-center gap-2">
            <MeetSpaceLogo className="w-7 h-7" />
            <span className="font-bold text-sm text-ink tracking-tight">
              MeetSpace
            </span>
          </div>

          {title && (
            <div className="hidden md:block mr-4">
              <h1 className="text-sm font-semibold text-ink leading-tight">{title}</h1>
              {subtitle && <p className="text-xs text-ink-soft">{subtitle}</p>}
            </div>
          )}

          {/* Global Command Search Trigger */}
          <button
            type="button"
            onClick={openCommandPalette}
            className="hidden sm:flex items-center justify-between w-full max-w-md h-10 px-3.5 rounded-xl bg-paper hover:border-accent/40 border border-line text-xs text-ink-soft shadow-xs transition-all cursor-pointer"
            aria-label={isVietnamese ? "Tìm kiếm nhanh" : "Quick search"}
          >
            <span className="flex items-center gap-2.5 truncate">
              <Search className="w-4 h-4 text-accent shrink-0" strokeWidth={1.85} />
              <span className="truncate">
                {isVietnamese
                  ? "Tìm cuộc họp, dán mã phòng (msp-...) hoặc mở nhanh..."
                  : "Search meetings, paste room code, or jump to..."}
              </span>
            </span>
            <kbd className="font-mono text-[10px] font-semibold px-2 py-0.5 bg-paper-deep border border-line text-ink-soft rounded-md shrink-0">
              ⌘K
            </kbd>
          </button>
        </div>

        {/* Right: Theme, Language & Primary Actions */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={togglePaperRoom}
            title={
              effectiveTheme === "room"
                ? isVietnamese
                  ? "Chuyển sang giao diện sáng"
                  : "Switch to light mode"
                : isVietnamese
                ? "Chuyển sang giao diện tối"
                : "Switch to dark mode"
            }
            aria-label={isVietnamese ? "Đổi giao diện sáng tối" : "Toggle theme"}
            className="w-9 h-9 rounded-xl border border-line bg-paper hover:bg-paper-deep flex items-center justify-center text-ink-soft hover:text-ink transition-colors cursor-pointer shadow-xs"
          >
            {effectiveTheme === "room" ? (
              <Sun className="w-4 h-4 text-[#F5B041]" strokeWidth={1.85} />
            ) : (
              <Moon className="w-4 h-4 text-ink" strokeWidth={1.85} />
            )}
          </button>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label="Language"
                className="flex items-center gap-1.5 h-9 px-3 rounded-xl border border-line bg-paper hover:bg-paper-deep text-xs font-semibold text-ink-soft hover:text-ink transition-colors cursor-pointer shadow-xs"
              >
                <Globe className="w-3.5 h-3.5 text-cyan" strokeWidth={1.85} />
                <span>{language === "vi" ? "VI" : "EN"}</span>
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              className="w-36 bg-paper border border-line rounded-xl shadow-xl p-1"
            >
              <DropdownMenuItem
                onClick={() => setLanguage("vi")}
                className="flex items-center justify-between text-xs py-2 px-2.5 rounded-lg cursor-pointer"
              >
                <span>Tiếng Việt</span>
                {language === "vi" && <Check className="w-3.5 h-3.5 text-accent" strokeWidth={2} />}
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => setLanguage("en")}
                className="flex items-center justify-between text-xs py-2 px-2.5 rounded-lg cursor-pointer"
              >
                <span>English</span>
                {language === "en" && <Check className="w-3.5 h-3.5 text-accent" strokeWidth={2} />}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <Button
            variant="outline"
            size="sm"
            onClick={handleOpenJoin}
            className="hidden sm:inline-flex items-center gap-1.5 h-9 px-3.5 text-xs"
          >
            <LogIn className="w-3.5 h-3.5 text-accent" strokeWidth={2} />
            <span>{t.joinRoom}</span>
          </Button>

          <Button
            variant="default"
            size="sm"
            onClick={handleOpenCreate}
            className="inline-flex items-center gap-1.5 h-9 px-4 text-xs"
          >
            <Plus className="w-4 h-4" strokeWidth={2.25} />
            <span className="hidden xs:inline">{t.newMeeting}</span>
          </Button>
        </div>
      </header>

      <CreateMeetingDialog open={createOpen} onOpenChange={setCreateOpen} />
      <JoinMeetingDialog open={joinOpen} onOpenChange={setJoinOpen} />
    </>
  );
}
