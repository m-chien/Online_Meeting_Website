"use client";

import * as React from "react";
import {
  Search,
  Plus,
  LogIn,
  Menu,
  Globe,
  Check,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { CreateMeetingDialog } from "@/components/shared/create-meeting-dialog";
import { JoinMeetingDialog } from "@/components/shared/join-meeting-dialog";
import { useLanguage } from "@/lib/i18n";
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
  const [searchQuery, setSearchQuery] = React.useState("");
  const { language, setLanguage, t } = useLanguage();

  return (
    <>
      <header className="sticky top-0 z-20 flex items-center justify-between h-16 px-4 md:px-8 bg-white/95 backdrop-blur-md border-b border-[#E5E9EE]">
        {/* Left: Mobile menu button & Header Titles */}
        <div className="flex items-center gap-3">
          <button
            onClick={onToggleMobileMenu}
            className="md:hidden p-2 rounded-lg text-[#263345] hover:bg-[#EDF1F5] focus:outline-none"
            aria-label="Toggle menu"
          >
            <Menu className="w-5 h-5" />
          </button>

          {title && (
            <div>
              <h1 className="text-base sm:text-lg font-bold text-[#263345] tracking-tight leading-tight">
                {title}
              </h1>
              {subtitle && (
                <p className="text-xs text-[#7B8795] hidden sm:block">
                  {subtitle}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Center: Search Bar */}
        <div className="hidden lg:flex items-center flex-1 max-w-md mx-6">
          <div className="relative w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#7B8795]" />
            <input
              type="text"
              placeholder={t.searchPlaceholder}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-9 pl-9 pr-12 rounded-xl bg-[#EDF1F5] text-xs text-[#263345] placeholder-[#7B8795] border border-transparent focus:border-[#293B52] focus:bg-white focus:outline-none transition-all"
            />
            <kbd className="absolute right-2.5 top-1/2 -translate-y-1/2 px-1.5 py-0.5 text-[10px] font-mono text-[#7B8795] bg-white rounded border border-[#E5E9EE]">
              /
            </kbd>
          </div>
        </div>

        {/* Right: Language Switcher & Meeting CTAs */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          {/* Language Switcher Dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                className="h-8 px-2.5 gap-1.5 text-xs font-medium border-[#E5E9EE] hover:bg-[#EDF1F5] text-[#263345]"
              >
                <Globe className="w-3.5 h-3.5 text-[#293B52]" />
                <span className="font-semibold">{language === "vi" ? "VI" : "EN"}</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-40 bg-white shadow-lg border border-[#E5E9EE] p-1">
              <DropdownMenuItem
                onClick={() => setLanguage("vi")}
                className="flex items-center justify-between text-xs py-2 cursor-pointer font-medium hover:bg-[#EDF1F5] rounded-lg"
              >
                <span className="flex items-center gap-2">
                  <span>🇻🇳</span>
                  <span>Tiếng Việt</span>
                </span>
                {language === "vi" && <Check className="w-3.5 h-3.5 text-[#739B85]" />}
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => setLanguage("en")}
                className="flex items-center justify-between text-xs py-2 cursor-pointer font-medium hover:bg-[#EDF1F5] rounded-lg"
              >
                <span className="flex items-center gap-2">
                  <span>🇺🇸</span>
                  <span>English</span>
                </span>
                {language === "en" && <Check className="w-3.5 h-3.5 text-[#739B85]" />}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setJoinOpen(true)}
            className="flex items-center gap-1.5 text-xs font-semibold border-[#E5E9EE] hover:bg-[#EDF1F5]"
          >
            <LogIn className="w-3.5 h-3.5 text-[#293B52]" />
            <span className="hidden sm:inline">{t.joinRoom}</span>
          </Button>

          <Button
            size="sm"
            onClick={() => setCreateOpen(true)}
            className="bg-[#293B52] text-white hover:bg-[#1E2D3E] flex items-center gap-1.5 text-xs font-semibold shadow-xs"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{t.newMeeting}</span>
          </Button>
        </div>
      </header>

      {/* Shared Dialogs */}
      <CreateMeetingDialog open={createOpen} onOpenChange={setCreateOpen} />
      <JoinMeetingDialog open={joinOpen} onOpenChange={setJoinOpen} />
    </>
  );
}
