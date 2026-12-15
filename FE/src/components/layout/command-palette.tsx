"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Command } from "cmdk";
import {
  Search,
  Video,
  LogIn,
  Globe,
  LayoutDashboard,
  Calendar,
  Users,
  Film,
  History,
  Settings,
  Plus,
} from "lucide-react";
import { useLanguage } from "@/lib/i18n";
import { useActiveMeeting } from "@/lib/active-meeting";
import { meetingApi, ApiMeeting } from "@/lib/api";
import { normalizeRoomCode } from "@/lib/utils";

interface CommandPaletteProps {
  onOpenCreate: () => void;
  onOpenJoin: () => void;
}

export function CommandPalette({ onOpenCreate, onOpenJoin }: CommandPaletteProps) {
  const router = useRouter();
  const { language, setLanguage, t, isVietnamese } = useLanguage();
  const { isBlockedFromAction, notifyBlocked } = useActiveMeeting();
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [activeMeetings, setActiveMeetings] = React.useState<ApiMeeting[]>([]);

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

  React.useEffect(() => {
    if (!open) return;
    let active = true;
    meetingApi
      .getMeetings({ size: 20, scope: "mine24h" })
      .then((res) => {
        if (!active) return;
        const items = (res?.content || []).filter(
          (m) => m.status === "LIVE" || m.status === "SCHEDULED"
        );
        setActiveMeetings(items);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [open]);

  if (!open) return null;

  const trimmed = query.trim();
  const looksLikeRoomCode =
    /^(msp-[a-z0-9-]+|https?:\/\/.+\/meeting\/[a-z0-9-]+)$/i.test(trimmed);
  const directCode = looksLikeRoomCode ? normalizeRoomCode(trimmed) : "";

  const go = (href: string) => {
    setOpen(false);
    setQuery("");
    router.push(href);
  };

  const goRoom = (code: string) => {
    if (isBlockedFromAction(code)) {
      setOpen(false);
      notifyBlocked(isVietnamese);
      return;
    }
    go(`/meeting/${encodeURIComponent(code)}`);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#1B1715]/55 backdrop-blur-[3px] flex items-start justify-center pt-[12vh] px-4"
      onClick={() => setOpen(false)}
    >
      <div
        className="w-full max-w-lg bg-paper border border-line rounded-2xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <Command label="Command Menu" className="flex flex-col">
          <div className="flex items-center gap-2.5 px-4 h-13 border-b border-line">
            <Search className="w-4 h-4 text-accent shrink-0" strokeWidth={2} />
            <Command.Input
              value={query}
              onValueChange={setQuery}
              placeholder={
                isVietnamese
                  ? "Tìm cuộc họp, nhập mã phòng (msp-...) hoặc chuyển trang..."
                  : "Search meetings, paste room code, or navigate..."
              }
              className="flex-1 bg-transparent text-sm text-ink placeholder:text-ink-soft/70 focus:outline-none"
              autoFocus
            />
            <kbd className="font-mono text-[10px] font-semibold px-2 py-0.5 bg-paper-deep border border-line text-ink-soft rounded-md">
              ESC
            </kbd>
          </div>

          <Command.List className="max-h-80 overflow-y-auto p-2 space-y-2">
            <Command.Empty className="py-8 text-center text-xs text-ink-soft">
              {isVietnamese ? "Không tìm thấy kết quả phù hợp." : "No results found."}
            </Command.Empty>

            {directCode && (
              <Command.Group heading={isVietnamese ? "Tham gia nhanh" : "Direct join"}>
                <Command.Item
                  value={`join-${directCode} ${query}`}
                  onSelect={() => goRoom(directCode)}
                  className="flex items-center justify-between px-3 py-2.5 rounded-xl text-sm text-ink cursor-pointer aria-selected:bg-accent aria-selected:text-accent-ink"
                >
                  <span className="flex items-center gap-2.5">
                    <Video className="w-4 h-4 shrink-0" strokeWidth={1.85} />
                    <span>
                      {isVietnamese ? "Tham gia phòng" : "Join room"}{" "}
                      <span className="font-mono font-semibold">{directCode}</span>
                    </span>
                  </span>
                </Command.Item>
              </Command.Group>
            )}

            {activeMeetings.length > 0 && (
              <Command.Group
                heading={
                  <span className="px-2 text-[11px] font-semibold text-ink-soft">
                    {isVietnamese ? "Đang phát & sắp tới" : "On-air & upcoming"}
                  </span>
                }
              >
                {activeMeetings.slice(0, 6).map((m) => (
                  <Command.Item
                    key={m.id}
                    value={`${m.title} ${m.meetingCode}`}
                    onSelect={() => goRoom(m.meetingCode)}
                    className="flex items-center justify-between px-3 py-2 rounded-xl text-sm text-ink cursor-pointer aria-selected:bg-paper-deep"
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-2 h-2 rounded-full shrink-0 ${
                          m.status === "LIVE" ? "bg-coral tally-live" : "bg-amber"
                        }`}
                      />
                      <span className="truncate font-medium">{m.title}</span>
                    </span>
                    <span className="font-mono text-xs text-ink-soft shrink-0 ml-3">
                      {m.meetingCode}
                    </span>
                  </Command.Item>
                ))}
              </Command.Group>
            )}

            <Command.Group
              heading={
                <span className="px-2 text-[11px] font-semibold text-ink-soft">
                  {isVietnamese ? "Hành động nhanh" : "Quick actions"}
                </span>
              }
            >
              <Command.Item
                value="new meeting create room tao phong"
                onSelect={() => {
                  setOpen(false);
                  onOpenCreate();
                }}
                className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-ink cursor-pointer aria-selected:bg-paper-deep"
              >
                <Plus className="w-4 h-4 text-accent" strokeWidth={2} />
                <span className="font-medium">{t.newMeeting}</span>
              </Command.Item>

              <Command.Item
                value="join code tham gia ma phong"
                onSelect={() => {
                  setOpen(false);
                  onOpenJoin();
                }}
                className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-ink cursor-pointer aria-selected:bg-paper-deep"
              >
                <LogIn className="w-4 h-4 text-ink-soft" strokeWidth={1.85} />
                <span>{t.joinRoom}</span>
              </Command.Item>

              <Command.Item
                value="language ngon ngu vietnamese english"
                onSelect={() => {
                  setLanguage(language === "vi" ? "en" : "vi");
                  setOpen(false);
                }}
                className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-ink cursor-pointer aria-selected:bg-paper-deep"
              >
                <Globe className="w-4 h-4 text-ink-soft" strokeWidth={1.85} />
                <span>
                  {isVietnamese ? "Chuyển ngôn ngữ sang English" : "Switch language to Tiếng Việt"}
                </span>
              </Command.Item>
            </Command.Group>

            <Command.Group
              heading={
                <span className="px-2 text-[11px] font-semibold text-ink-soft">
                  {isVietnamese ? "Điều hướng" : "Navigation"}
                </span>
              }
            >
              {[
                { label: t.navDashboard, href: "/dashboard", icon: LayoutDashboard },
                { label: t.navMeetings, href: "/meetings", icon: Video },
                { label: t.navSchedule, href: "/schedule", icon: Calendar },
                { label: t.navContacts, href: "/contacts", icon: Users },
                { label: t.navRecordings, href: "/recordings", icon: Film },
                { label: t.navHistory, href: "/history", icon: History },
                { label: t.navSettings, href: "/settings", icon: Settings },
              ].map((nav) => {
                const Icon = nav.icon;
                return (
                  <Command.Item
                    key={nav.href}
                    value={`${nav.label} ${nav.href}`}
                    onSelect={() => go(nav.href)}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-ink cursor-pointer aria-selected:bg-paper-deep"
                  >
                    <Icon className="w-4 h-4 text-ink-soft" strokeWidth={1.85} />
                    <span>{nav.label}</span>
                  </Command.Item>
                );
              })}
            </Command.Group>
          </Command.List>
        </Command>
      </div>
    </div>
  );
}
