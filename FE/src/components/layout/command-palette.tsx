"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Command } from "cmdk";
import { motion, AnimatePresence } from "motion/react";
import {
  ArrowRight,
  Calendar,
  Film,
  Globe,
  History,
  LayoutDashboard,
  LogIn,
  Moon,
  Plus,
  Search,
  Settings,
  Sun,
  TrainFront,
  Users,
  Video,
} from "lucide-react";
import { meetingApi, ApiMeeting } from "@/lib/api";
import { getStationFallbackMeetings, mapApiMeetingToStation, StationMeeting } from "@/lib/station-data";
import { useLanguage } from "@/lib/i18n";
import { useAppTheme } from "@/lib/theme";
import { TRANSITION_MICRO, useMotionBudget } from "@/lib/motion";
import { navigateWithStationWipe } from "@/lib/station-transition";

interface CommandPaletteProps {
  onOpenCreate: () => void;
  onOpenJoin: () => void;
}

function extractRoomCode(raw: string): string | null {
  const cleaned = raw.trim();
  if (!cleaned) return null;
  let candidate = cleaned;
  if (candidate.includes("/")) {
    const parts = candidate.replace(/\/+$/, "").split("/");
    candidate = parts[parts.length - 1].split("?")[0];
  }
  if (/^[a-zA-Z0-9_-]{3,28}$/.test(candidate)) {
    return candidate;
  }
  return null;
}

export function CommandPalette({ onOpenCreate, onOpenJoin }: CommandPaletteProps) {
  const router = useRouter();
  const budget = useMotionBudget();
  const { language, setLanguage, t, isVietnamese } = useLanguage();
  const { effectiveTheme, togglePaperRoom } = useAppTheme();
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [liveTrips, setLiveTrips] = React.useState<StationMeeting[]>([]);

  // Keyboard shortcuts: Cmd+K, Ctrl+K, or "/" outside editable inputs
  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((prev) => !prev);
        return;
      }

      if (e.key === "/" && !e.metaKey && !e.ctrlKey && !e.altKey) {
        const tag = (e.target as HTMLElement | null)?.tagName;
        const isEditable = (e.target as HTMLElement | null)?.isContentEditable;
        if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || isEditable) {
          return;
        }
        e.preventDefault();
        setOpen(true);
      }

      if (e.key === "Escape") {
        setOpen(false);
      }
    };

    const onOpenEvent = () => setOpen(true);

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("meetspace:open-command-palette", onOpenEvent);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("meetspace:open-command-palette", onOpenEvent);
    };
  }, []);

  // Load live trips when opened
  React.useEffect(() => {
    if (!open) return;
    let active = true;
    meetingApi
      .getMeetings({ size: 20 })
      .then((res) => {
        if (!active) return;
        const source =
          res && res.content && res.content.length > 0
            ? res.content.map((m: ApiMeeting, idx: number) =>
                mapApiMeetingToStation(m, idx, isVietnamese)
              )
            : getStationFallbackMeetings(isVietnamese, Date.now());
        setLiveTrips(source.filter((m) => m.status === "in_progress" || m.status === "upcoming"));
      })
      .catch(() => {
        if (!active) return;
        setLiveTrips(
          getStationFallbackMeetings(isVietnamese, Date.now()).filter(
            (m) => m.status === "in_progress" || m.status === "upcoming"
          )
        );
      });
    return () => {
      active = false;
    };
  }, [open, isVietnamese]);

  const directRoomCode = React.useMemo(() => extractRoomCode(query), [query]);

  const go = (href: string, withWipe = false) => {
    setOpen(false);
    setQuery("");
    if (withWipe) {
      navigateWithStationWipe(href, (url) => router.push(url));
    } else {
      router.push(href);
    }
  };

  const navItems = [
    { label: t.navDashboard, href: "/dashboard", icon: LayoutDashboard, shortcut: "G D" },
    { label: t.navMeetings, href: "/meetings", icon: Video, shortcut: "G M" },
    { label: t.navSchedule, href: "/schedule", icon: Calendar, shortcut: "G L" },
    { label: t.navContacts, href: "/contacts", icon: Users, shortcut: "G C" },
    { label: t.navRecordings, href: "/recordings", icon: Film, shortcut: "G R" },
    { label: t.navHistory, href: "/history", icon: History, shortcut: "G H" },
    { label: t.navSettings, href: "/settings", icon: Settings, shortcut: "G S" },
  ];

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4 bg-room/60"
          onClick={() => setOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label={isVietnamese ? "Bảng lệnh nhanh" : "Command Palette"}
        >
          <motion.div
            initial={budget === "none" ? false : { opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={budget === "none" ? { opacity: 0 } : { opacity: 0, scale: 0.97 }}
            transition={TRANSITION_MICRO}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl bg-paper border border-ink rounded-sm shadow-hard overflow-hidden text-ink"
          >
            <Command
              label={isVietnamese ? "Bảng lệnh MeetSpace" : "MeetSpace Commands"}
              shouldFilter={true}
              className="w-full"
            >
              {/* Search Bar */}
              <div className="flex items-center gap-2.5 px-4 py-3 border-b border-line bg-paper-deep/50">
                <Search className="w-4 h-4 text-ink-soft shrink-0" strokeWidth={1.5} />
                <Command.Input
                  autoFocus
                  value={query}
                  onValueChange={setQuery}
                  placeholder={
                    isVietnamese
                      ? "Gõ mã phòng (vd. MSP-26B), tên chuyến hoặc lệnh..."
                      : "Type room code (e.g. MSP-26B), trip, or command..."
                  }
                  className="w-full bg-transparent text-sm text-ink placeholder:text-ink-soft/70 focus:outline-none"
                />
                <kbd className="font-mono text-[10px] uppercase px-1.5 py-0.5 rounded-sm border border-line bg-paper text-ink-soft">
                  ESC
                </kbd>
              </div>

              <Command.List className="max-h-[360px] overflow-y-auto p-2 space-y-2">
                <Command.Empty className="py-8 text-center text-xs text-ink-soft">
                  {isVietnamese ? "Không tìm thấy lệnh phù hợp." : "No matching commands."}
                </Command.Empty>

                {/* Instant Board by Code */}
                {directRoomCode && (
                  <Command.Group
                    heading={
                      <span className="font-mono text-[10px] uppercase tracking-wider text-ink-soft px-2">
                        {isVietnamese ? "Vào nhanh bằng mã" : "Direct Boarding"}
                      </span>
                    }
                  >
                    <motion.div layout={budget !== "none"}>
                      <Command.Item
                        value={`board-${directRoomCode} ${query}`}
                        onSelect={() => go(`/meeting/${encodeURIComponent(directRoomCode)}`, true)}
                        className="flex items-center justify-between px-3 py-2.5 mt-1 rounded-sm border border-accent bg-accent/10 text-ink cursor-pointer aria-selected:bg-accent aria-selected:text-accent-ink transition-colors"
                      >
                        <div className="flex items-center gap-2.5">
                          <TrainFront className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                          <span className="text-xs font-medium">
                            {isVietnamese ? "Lên tàu" : "Board"}{" "}
                            <span className="font-mono uppercase font-semibold">
                              {directRoomCode}
                            </span>
                          </span>
                        </div>
                        <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} />
                      </Command.Item>
                    </motion.div>
                  </Command.Group>
                )}

                {/* Running & Upcoming Trips */}
                {liveTrips.length > 0 && (
                  <Command.Group
                    heading={
                      <span className="font-mono text-[10px] uppercase tracking-wider text-ink-soft px-2">
                        {isVietnamese ? "Chuyến đang chạy" : "Active Departures"}
                      </span>
                    }
                  >
                    {liveTrips.map((m) => (
                      <motion.div key={m.id} layout={budget !== "none"}>
                        <Command.Item
                          value={`${m.title} ${m.roomId} ${m.host.name}`}
                          onSelect={() => go(`/meeting/${m.roomId}`, true)}
                          className="flex items-center justify-between px-3 py-2 rounded-sm text-xs text-ink cursor-pointer aria-selected:bg-paper-deep aria-selected:border-ink border border-transparent transition-colors"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className={`w-2 h-2 rounded-full shrink-0 ${
                                m.status === "in_progress" ? "bg-moss" : "bg-accent"
                              }`}
                            />
                            <span className="font-medium truncate">{m.title}</span>
                          </div>
                          <span className="font-mono text-[10px] uppercase tracking-wider text-ink-soft shrink-0 ml-3">
                            {m.roomId} · {m.departureHHMM}
                          </span>
                        </Command.Item>
                      </motion.div>
                    ))}
                  </Command.Group>
                )}

                {/* Actions */}
                <Command.Group
                  heading={
                    <span className="font-mono text-[10px] uppercase tracking-wider text-ink-soft px-2">
                      {isVietnamese ? "Hành động" : "Actions"}
                    </span>
                  }
                >
                  <motion.div layout={budget !== "none"}>
                    <Command.Item
                      value="new meeting mở phòng mới create"
                      onSelect={() => {
                        setOpen(false);
                        onOpenCreate();
                      }}
                      className="flex items-center justify-between px-3 py-2 rounded-sm text-xs text-ink cursor-pointer aria-selected:bg-paper-deep"
                    >
                      <span className="flex items-center gap-2.5">
                        <Plus className="w-4 h-4 text-accent" strokeWidth={1.5} />
                        <span>{isVietnamese ? "Mở phòng mới" : "Create new room"}</span>
                      </span>
                      <kbd className="font-mono text-[10px] text-ink-soft">N</kbd>
                    </Command.Item>
                  </motion.div>

                  <motion.div layout={budget !== "none"}>
                    <Command.Item
                      value="join room vào bằng mã phòng"
                      onSelect={() => {
                        setOpen(false);
                        onOpenJoin();
                      }}
                      className="flex items-center justify-between px-3 py-2 rounded-sm text-xs text-ink cursor-pointer aria-selected:bg-paper-deep"
                    >
                      <span className="flex items-center gap-2.5">
                        <LogIn className="w-4 h-4 text-ink-soft" strokeWidth={1.5} />
                        <span>{isVietnamese ? "Vào bằng mã phòng" : "Join by room code"}</span>
                      </span>
                      <kbd className="font-mono text-[10px] text-ink-soft">J</kbd>
                    </Command.Item>
                  </motion.div>

                  <motion.div layout={budget !== "none"}>
                    <Command.Item
                      value="toggle language đổi ngôn ngữ vi en"
                      onSelect={() => {
                        setLanguage(language === "vi" ? "en" : "vi");
                        setOpen(false);
                      }}
                      className="flex items-center justify-between px-3 py-2 rounded-sm text-xs text-ink cursor-pointer aria-selected:bg-paper-deep"
                    >
                      <span className="flex items-center gap-2.5">
                        <Globe className="w-4 h-4 text-ink-soft" strokeWidth={1.5} />
                        <span>
                          {isVietnamese
                            ? "Đổi ngôn ngữ (Tiếng Việt / English)"
                            : "Switch language (VI / EN)"}
                        </span>
                      </span>
                      <kbd className="font-mono text-[10px] uppercase text-ink-soft">
                        {language === "vi" ? "VI → EN" : "EN → VI"}
                      </kbd>
                    </Command.Item>
                  </motion.div>

                  <motion.div layout={budget !== "none"}>
                    <Command.Item
                      value="toggle theme dark mode giấy ấm phòng tối ấm giao diện"
                      onSelect={() => {
                        togglePaperRoom();
                        setOpen(false);
                      }}
                      className="flex items-center justify-between px-3 py-2 rounded-sm text-xs text-ink cursor-pointer aria-selected:bg-paper-deep"
                    >
                      <span className="flex items-center gap-2.5">
                        {effectiveTheme === "room" ? (
                          <Sun className="w-4 h-4 text-accent" strokeWidth={1.5} />
                        ) : (
                          <Moon className="w-4 h-4 text-ink-soft" strokeWidth={1.5} />
                        )}
                        <span>
                          {effectiveTheme === "room"
                            ? isVietnamese
                              ? "Chuyển giao diện: Giấy ấm"
                              : "Switch to Warm Paper"
                            : isVietnamese
                            ? "Chuyển giao diện: Phòng tối ấm"
                            : "Switch to Warm Room"}
                        </span>
                      </span>
                      <kbd className="font-mono text-[10px] uppercase text-ink-soft">
                        {effectiveTheme === "room" ? "PAPER" : "ROOM"}
                      </kbd>
                    </Command.Item>
                  </motion.div>
                </Command.Group>

                {/* Navigation */}
                <Command.Group
                  heading={
                    <span className="font-mono text-[10px] uppercase tracking-wider text-ink-soft px-2">
                      {isVietnamese ? "Điều hướng" : "Navigation"}
                    </span>
                  }
                >
                  {navItems.map((item) => {
                    const Icon = item.icon;
                    return (
                      <motion.div key={item.href} layout={budget !== "none"}>
                        <Command.Item
                          value={`${item.label} ${item.href}`}
                          onSelect={() => go(item.href)}
                          className="flex items-center justify-between px-3 py-2 rounded-sm text-xs text-ink cursor-pointer aria-selected:bg-paper-deep"
                        >
                          <span className="flex items-center gap-2.5">
                            <Icon className="w-4 h-4 text-ink-soft" strokeWidth={1.5} />
                            <span>{item.label}</span>
                          </span>
                          <kbd className="font-mono text-[10px] text-ink-soft">
                            {item.shortcut}
                          </kbd>
                        </Command.Item>
                      </motion.div>
                    );
                  })}
                </Command.Group>
              </Command.List>
            </Command>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
