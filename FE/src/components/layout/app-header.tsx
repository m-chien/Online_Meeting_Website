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
import { MagneticButton } from "@/components/ui/magnetic-button";
import { MeetSpaceLogo } from "@/components/ui/brand-icons";
import { CreateMeetingDialog } from "@/components/shared/create-meeting-dialog";
import { JoinMeetingDialog } from "@/components/shared/join-meeting-dialog";
import { useLanguage } from "@/lib/i18n";
import { useAppTheme } from "@/lib/theme";
import { useMotionBudget } from "@/lib/motion";
import { cn } from "@/lib/utils";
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
  const [isCompact, setIsCompact] = React.useState(false);
  const headerRef = React.useRef<HTMLElement | null>(null);
  const budget = useMotionBudget();
  const { language, setLanguage, t, isVietnamese } = useLanguage();
  const { effectiveTheme, togglePaperRoom } = useAppTheme();

  // Shrink header height & strengthen hairline rule cleanly on scroll via GSAP ScrollTrigger
  React.useEffect(() => {
    const scroller = document.querySelector("[data-dashboard-scroll]");
    if (!scroller) return;

    let cancelled = false;
    let triggerInstance: { kill: () => void } | null = null;

    if (budget !== "none") {
      Promise.all([import("gsap"), import("gsap/ScrollTrigger")])
        .then(([{ gsap }, { ScrollTrigger }]) => {
          if (cancelled) return;
          gsap.registerPlugin(ScrollTrigger);
          triggerInstance = ScrollTrigger.create({
            scroller,
            start: 28,
            onEnter: () => setIsCompact(true),
            onLeaveBack: () => setIsCompact(false),
          });
        })
        .catch(() => {});
    }

    return () => {
      cancelled = true;
      if (triggerInstance) triggerInstance.kill();
    };
  }, [budget]);

  const openCommandPalette = () => {
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("meetspace:open-command-palette"));
    }
  };

  return (
    <>
      <header
        ref={headerRef}
        className={cn(
          "sticky top-0 z-20 flex items-center justify-between h-16 px-4 md:px-8 bg-paper transition-[border-color,box-shadow] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]",
          isCompact
            ? "border-b border-ink shadow-[0_2px_0_0_#D6CAB6]"
            : "border-b border-line"
        )}
      >
        {/* Left: Mobile menu button & Header Titles */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onToggleMobileMenu}
            className="editorial-focus md:hidden p-2 rounded-sm text-ink hover:bg-paper-deep transition-colors cursor-pointer"
            aria-label="Mở thanh điều hướng"
          >
            <Menu className="w-5 h-5" strokeWidth={1.5} />
          </button>

          <div className="flex md:hidden items-center gap-2">
            <MeetSpaceLogo className="w-8 h-8" />
            <span className="font-editorial font-semibold text-base text-ink tracking-tight">
              MeetSpace
            </span>
          </div>

          {title && (
            <div className="hidden md:block">
              <h1 className="font-editorial text-lg font-medium text-ink leading-tight">
                {title}
              </h1>
              {subtitle && (
                <p className="text-xs text-ink-soft hidden sm:block">
                  {subtitle}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Center: Single Global Command Trigger */}
        <div className="hidden lg:flex items-center flex-1 max-w-md mx-6">
          <button
            type="button"
            onClick={openCommandPalette}
            className="editorial-focus w-full h-9 px-3.5 rounded-sm bg-paper-deep/60 hover:bg-paper-deep border border-line hover:border-ink flex items-center justify-between text-xs text-ink-soft transition-colors cursor-pointer"
            aria-label={isVietnamese ? "Mở bảng lệnh nhanh" : "Open command palette"}
          >
            <span className="flex items-center gap-2.5 truncate">
              <Search className="w-3.5 h-3.5 text-ink-soft shrink-0" strokeWidth={1.5} />
              <span className="truncate">
                {isVietnamese
                  ? "Tìm chuyến họp, dán mã phòng hoặc gõ lệnh..."
                  : "Find meeting, paste code, or run command..."}
              </span>
            </span>
            <kbd className="font-mono text-[10px] uppercase tracking-wider px-1.5 py-0.5 bg-paper border border-line text-ink-soft rounded-sm shrink-0">
              ⌘K
            </kbd>
          </button>
        </div>

        {/* Right: Theme Switcher, Language Switcher & Meeting CTAs */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={togglePaperRoom}
            title={
              effectiveTheme === "paper"
                ? isVietnamese
                  ? "Chuyển sang Phòng tối ấm"
                  : "Switch to Warm Room"
                : isVietnamese
                ? "Chuyển sang Giấy ấm"
                : "Switch to Warm Paper"
            }
            aria-label={
              effectiveTheme === "paper"
                ? "Chuyển sang Phòng tối ấm"
                : "Chuyển sang Giấy ấm"
            }
            className="h-9 px-2.5 gap-1.5 font-mono text-[11px] uppercase tracking-wider"
          >
            {effectiveTheme === "room" ? (
              <Sun className="w-3.5 h-3.5 text-accent" strokeWidth={1.5} />
            ) : (
              <Moon className="w-3.5 h-3.5 text-ink-soft" strokeWidth={1.5} />
            )}
            <span className="hidden xl:inline">
              {effectiveTheme === "room"
                ? isVietnamese
                  ? "Tối ấm"
                  : "Room"
                : isVietnamese
                ? "Giấy ấm"
                : "Paper"}
            </span>
          </Button>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                className="h-9 px-3 gap-1.5 font-mono text-xs uppercase tracking-wider"
              >
                <Globe className="w-3.5 h-3.5 text-ink-soft" strokeWidth={1.5} />
                <span>{language === "vi" ? "VI" : "EN"}</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              className="w-40 bg-paper border border-ink rounded-sm shadow-hard p-1 text-ink"
            >
              <DropdownMenuItem
                onClick={() => setLanguage("vi")}
                className="flex items-center justify-between text-xs py-2 px-2.5 cursor-pointer rounded-sm hover:bg-paper-deep"
              >
                <span className="flex items-center gap-2">
                  <span className="font-mono text-[10px] uppercase text-ink-soft">VI</span>
                  <span>Tiếng Việt</span>
                </span>
                {language === "vi" && <Check className="w-3.5 h-3.5 text-accent" strokeWidth={1.5} />}
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => setLanguage("en")}
                className="flex items-center justify-between text-xs py-2 px-2.5 cursor-pointer rounded-sm hover:bg-paper-deep"
              >
                <span className="flex items-center gap-2">
                  <span className="font-mono text-[10px] uppercase text-ink-soft">EN</span>
                  <span>English</span>
                </span>
                {language === "en" && <Check className="w-3.5 h-3.5 text-accent" strokeWidth={1.5} />}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setJoinOpen(true)}
            className="h-9 flex items-center gap-1.5 text-xs"
          >
            <LogIn className="w-3.5 h-3.5 text-ink" strokeWidth={1.5} />
            <span className="hidden sm:inline">{t.joinRoom}</span>
          </Button>

          <MagneticButton>
            <Button
              variant="accent"
              size="sm"
              onClick={() => setCreateOpen(true)}
              className="h-9 flex items-center gap-1.5 text-xs px-4"
            >
              <Plus className="w-4 h-4" strokeWidth={1.5} />
              <span>{t.newMeeting}</span>
            </Button>
          </MagneticButton>
        </div>
      </header>

      <CreateMeetingDialog open={createOpen} onOpenChange={setCreateOpen} />
      <JoinMeetingDialog open={joinOpen} onOpenChange={setJoinOpen} />
    </>
  );
}
