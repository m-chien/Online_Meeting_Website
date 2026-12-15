"use client";

import * as React from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "motion/react";
import NumberFlow from "@number-flow/react";
import {
  Plus,
  Search,
  Copy,
  Check,
  LayoutGrid,
  List,
  Video,
  DoorOpen,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { CreateMeetingDialog } from "@/components/shared/create-meeting-dialog";
import { ConferenceRoomStage } from "@/components/studio/conference-room-stage";
import { DayTimelineRuler } from "@/components/studio/day-timeline-ruler";
import { RoomDoorplateCard } from "@/components/studio/room-doorplate-card";
import { StationMeeting, mapApiMeetingToStation } from "@/lib/station-data";
import { EDITORIAL_SPRING, TRANSITION_MICRO, useMotionBudget } from "@/lib/motion";
import { getInitials, cn } from "@/lib/utils";
import { meetingApi, ApiMeeting } from "@/lib/api";
import { useLanguage } from "@/lib/i18n";

export default function MeetingsPage() {
  const { t, isVietnamese } = useLanguage();
  const budget = useMotionBudget();

  const collectionRef = React.useRef<HTMLDivElement | null>(null);
  const flipStateRef = React.useRef<unknown>(null);

  const [search, setSearch] = React.useState("");
  const [tab, setTab] = React.useState<"all" | "in_progress" | "upcoming" | "completed">("all");
  const [viewMode, setViewMode] = React.useState<"cards" | "table">("cards");
  const [createOpen, setCreateOpen] = React.useState(false);
  const [copiedId, setCopiedId] = React.useState<string | null>(null);
  const [hoveredMeetingId, setHoveredMeetingId] = React.useState<string | null>(null);

  const [meetings, setMeetings] = React.useState<StationMeeting[]>([]);
  const [isDbConnected, setIsDbConnected] = React.useState(false);
  const [isLoading, setIsLoading] = React.useState(true);

  const fetchMeetings = React.useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await meetingApi.getMeetings({ size: 50 });
      const list = res?.content || [];
      setMeetings(
        list.map((m: ApiMeeting, index: number) =>
          mapApiMeetingToStation(m, index, isVietnamese)
        )
      );
      setIsDbConnected(true);
    } catch {
      setMeetings([]);
      setIsDbConnected(false);
    } finally {
      setIsLoading(false);
    }
  }, [isVietnamese]);

  React.useEffect(() => {
    let active = true;
    meetingApi
      .getMeetings({ size: 50 })
      .then((res) => {
        if (!active) return;
        const list = res?.content || [];
        setMeetings(
          list.map((m: ApiMeeting, index: number) =>
            mapApiMeetingToStation(m, index, isVietnamese)
          )
        );
        setIsDbConnected(true);
      })
      .catch(() => {
        if (!active) return;
        setMeetings([]);
        setIsDbConnected(false);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isVietnamese]);

  // GSAP Flip morph between Room Doorplate Grid <-> Schedule Table
  const switchViewMode = React.useCallback(
    async (nextMode: "cards" | "table") => {
      if (nextMode === viewMode) return;
      if (budget !== "none" && collectionRef.current) {
        try {
          const [{ gsap }, { Flip }] = await Promise.all([
            import("gsap"),
            import("gsap/Flip"),
          ]);
          gsap.registerPlugin(Flip);
          const targets = collectionRef.current.querySelectorAll("[data-flip-id]");
          if (targets.length > 0) {
            flipStateRef.current = Flip.getState(targets);
          }
        } catch {
          flipStateRef.current = null;
        }
      }
      setViewMode(nextMode);
    },
    [viewMode, budget]
  );

  React.useLayoutEffect(() => {
    const state = flipStateRef.current;
    if (!state || budget === "none") {
      flipStateRef.current = null;
      return;
    }
    flipStateRef.current = null;
    import("gsap/Flip")
      .then(({ Flip }) => {
        Flip.from(state as Parameters<typeof Flip.from>[0], {
          duration: 0.42,
          ease: "power3.out",
          stagger: 0.025,
          simple: true,
        });
      })
      .catch(() => {});
  }, [viewMode, budget]);

  const counts = React.useMemo(() => {
    return {
      all: meetings.length,
      in_progress: meetings.filter((m) => m.status === "in_progress").length,
      upcoming: meetings.filter((m) => m.status === "upcoming").length,
      completed: meetings.filter((m) => m.status === "completed").length,
    };
  }, [meetings]);

  const spotlightMeeting = React.useMemo(() => {
    return (
      meetings.find((m) => m.status === "in_progress") ||
      meetings.find((m) => m.status === "upcoming") ||
      meetings[0] ||
      null
    );
  }, [meetings]);

  const filteredMeetings = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return meetings.filter((m) => {
      const matchesSearch =
        !q ||
        m.title.toLowerCase().includes(q) ||
        m.roomId.toLowerCase().includes(q) ||
        m.host.name.toLowerCase().includes(q);
      if (!matchesSearch) return false;
      if (tab === "all") return true;
      return m.status === tab;
    });
  }, [meetings, search, tab]);

  const handleCopy = (roomId: string) => {
    const link =
      typeof window !== "undefined"
        ? `${window.location.origin}/meeting/${roomId}`
        : `/meeting/${roomId}`;
    navigator.clipboard.writeText(link);
    setCopiedId(roomId);
    toast.success(isVietnamese ? "Đã sao chép liên kết phòng họp" : "Meeting link copied", {
      description: roomId,
    });
    window.setTimeout(() => setCopiedId(null), 2000);
  };

  // Click on DayTimelineRuler block -> ensure visible & smooth scroll to matching doorplate card
  const handleJumpToMeeting = (meetingId: string) => {
    const existsInFiltered = filteredMeetings.some((m) => m.id === meetingId);
    if (!existsInFiltered) {
      setSearch("");
      setTab("all");
    }
    setHoveredMeetingId(meetingId);

    window.setTimeout(() => {
      const el = document.getElementById(`room-card-${meetingId}`);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }, existsInFiltered ? 0 : 80);

    window.setTimeout(() => {
      setHoveredMeetingId((prev) => (prev === meetingId ? null : prev));
    }, 1800);
  };

  return (
    <div className="px-4 md:px-8 py-6 max-w-7xl mx-auto space-y-6">
      {/* 1. Architectural Conference Room Floorplan Hero */}
      <ConferenceRoomStage
        spotlight={spotlightMeeting}
        counts={counts}
        isVietnamese={isVietnamese}
        isLoading={isLoading}
        isDbConnected={isDbConnected}
        dbBadgeLabel={t.dbConnectedBadge}
        onRefresh={fetchMeetings}
        onCreateNew={() => setCreateOpen(true)}
      />

      {/* 2. Interactive 24-Hour Day Timeline Ruler (2-Way Sync with Cards Below) */}
      <DayTimelineRuler
        meetings={meetings}
        hoveredMeetingId={hoveredMeetingId}
        onHoverMeeting={setHoveredMeetingId}
        onSelectMeeting={handleJumpToMeeting}
        isVietnamese={isVietnamese}
      />

      {/* 3. Filter Bar with Motion Spring layoutId Pill + GSAP Flip View Switcher */}
      <div className="studio-card rounded-2xl p-3.5 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-accent absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              isVietnamese
                ? "Tìm theo tên cuộc họp, mã phòng hoặc chủ phòng..."
                : "Search by meeting title, room code, or host..."
            }
            className="pl-9 h-9"
          />
        </div>

        <div className="flex items-center gap-2.5 overflow-x-auto pb-0.5 lg:pb-0">
          <div
            role="tablist"
            aria-label={isVietnamese ? "Lọc trạng thái phòng họp" : "Filter meeting room status"}
            className="flex items-center gap-1 bg-paper-deep p-1 rounded-xl border border-line shrink-0"
          >
            {[
              { id: "all" as const, label: isVietnamese ? "Tất cả" : "All", count: counts.all, dot: "bg-ink" },
              { id: "in_progress" as const, label: isVietnamese ? "Đang họp" : "In session", count: counts.in_progress, dot: "bg-coral" },
              { id: "upcoming" as const, label: isVietnamese ? "Sắp tới" : "Scheduled", count: counts.upcoming, dot: "bg-accent" },
              { id: "completed" as const, label: isVietnamese ? "Đã kết thúc" : "Ended", count: counts.completed, dot: "bg-brass" },
            ].map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  role="tab"
                  aria-selected={active}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={cn(
                    "relative px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1.5",
                    active ? "text-accent-ink" : "text-ink-soft hover:text-ink"
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="studio-room-tab-pill"
                      transition={EDITORIAL_SPRING}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-lg studio-btn-primary"
                    />
                  )}
                  <span
                    className={cn(
                      "relative z-10 w-1.5 h-1.5 rounded-full",
                      active ? "bg-current" : item.dot
                    )}
                  />
                  <span className="relative z-10">{item.label}</span>
                  <span
                    className={cn(
                      "relative z-10 font-mono text-[11px] tabular-nums",
                      active ? "opacity-85" : "text-ink-soft"
                    )}
                  >
                    (<NumberFlow value={item.count} />)
                  </span>
                </button>
              );
            })}
          </div>

          {/* GSAP Flip Grid <-> Table Switcher */}
          <div className="hidden sm:flex items-center gap-1 bg-paper-deep p-1 rounded-xl border border-line shrink-0">
            <button
              type="button"
              onClick={() => switchViewMode("cards")}
              className={cn(
                "p-1.5 rounded-lg transition-colors cursor-pointer",
                viewMode === "cards"
                  ? "bg-paper text-accent shadow-xs"
                  : "text-ink-soft hover:text-ink"
              )}
              aria-label={isVietnamese ? "Dạng biển phòng họp" : "Room doorplate grid"}
              title={isVietnamese ? "Dạng biển phòng" : "Room Cards"}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => switchViewMode("table")}
              className={cn(
                "p-1.5 rounded-lg transition-colors cursor-pointer",
                viewMode === "table"
                  ? "bg-paper text-accent shadow-xs"
                  : "text-ink-soft hover:text-ink"
              )}
              aria-label={isVietnamese ? "Dạng bảng danh sách" : "Table schedule view"}
              title={isVietnamese ? "Dạng bảng" : "Table View"}
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* 4. Meeting Room Doorplates Grid or Schedule Table */}
      <div ref={collectionRef}>
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="studio-card rounded-2xl overflow-hidden animate-pulse"
              >
                <div className="h-40 bg-paper-deep" />
                <div className="p-5 space-y-3">
                  <div className="h-4 w-2/3 bg-paper-deep rounded" />
                  <div className="h-8 w-full bg-paper-deep rounded-xl" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredMeetings.length === 0 ? (
          <div className="studio-card rounded-2xl py-16 px-6 text-center space-y-3.5">
            <div className="w-16 h-16 rounded-2xl bg-accent-soft border border-accent/20 text-accent mx-auto flex items-center justify-center">
              <DoorOpen className="w-7 h-7" />
            </div>
            <h3 className="text-base font-bold text-ink">
              {search.trim() || tab !== "all"
                ? isVietnamese
                  ? "Không tìm thấy phòng họp phù hợp"
                  : "No matching meeting rooms found"
                : isVietnamese
                ? "Hôm nay chưa có phòng họp nào"
                : "No meetings scheduled today"}
            </h3>
            <p className="text-sm text-ink-soft max-w-sm mx-auto">
              {search.trim() || tab !== "all"
                ? isVietnamese
                  ? "Thử xóa bộ lọc hoặc tìm kiếm với từ khóa khác."
                  : "Try clearing filters or searching with different keywords."
                : isVietnamese
                ? "Mở một phòng họp mới để bắt đầu trao đổi cùng nhóm ngay nhé."
                : "Open a new room to start collaborating with your team."}
            </p>
            <div className="pt-2 flex items-center justify-center gap-2.5">
              {(search.trim() || tab !== "all") && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setSearch("");
                    setTab("all");
                  }}
                >
                  {isVietnamese ? "Xóa bộ lọc" : "Clear filters"}
                </Button>
              )}
              <Button variant="accent" size="sm" onClick={() => setCreateOpen(true)}>
                <Plus className="w-4 h-4" />
                <span>{isVietnamese ? "Mở phòng mới" : "New meeting"}</span>
              </Button>
            </div>
          </div>
        ) : viewMode === "cards" ? (
          <motion.div
            layout={budget !== "none"}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pb-4"
          >
            <AnimatePresence mode="popLayout">
              {filteredMeetings.map((m, idx) => (
                <motion.div
                  key={m.id}
                  layout={budget !== "none" ? "position" : false}
                  initial={budget === "none" ? false : { opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={budget === "none" ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
                  transition={TRANSITION_MICRO}
                >
                  <RoomDoorplateCard
                    meeting={m}
                    roomIndex={idx}
                    isVietnamese={isVietnamese}
                    isCopied={copiedId === m.roomId}
                    isHighlighted={hoveredMeetingId === m.id}
                    onHoverChange={(isHov) => setHoveredMeetingId(isHov ? m.id : null)}
                    onCopyLink={handleCopy}
                  />
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>
        ) : (
          <div className="studio-card rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-paper-deep/75 text-ink-soft border-b border-line font-semibold">
                  <tr>
                    <th className="py-3.5 px-4">{isVietnamese ? "Phòng họp" : "Meeting room"}</th>
                    <th className="py-3.5 px-4">{isVietnamese ? "Mã phòng" : "Room code"}</th>
                    <th className="py-3.5 px-4">{isVietnamese ? "Khung giờ" : "Time"}</th>
                    <th className="py-3.5 px-4">{isVietnamese ? "Chủ phòng" : "Host"}</th>
                    <th className="py-3.5 px-4">{isVietnamese ? "Trạng thái" : "Status"}</th>
                    <th className="py-3.5 px-4 text-right">{isVietnamese ? "Thao tác" : "Actions"}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line text-ink">
                  {filteredMeetings.map((m, idx) => {
                    const isHighlighted = hoveredMeetingId === m.id;
                    return (
                      <tr
                        key={m.id}
                        id={`room-card-${m.id}`}
                        data-flip-id={`room-${m.id}`}
                        onMouseEnter={() => setHoveredMeetingId(m.id)}
                        onMouseLeave={() => setHoveredMeetingId(null)}
                        className={cn(
                          "hover:bg-paper-deep/45 transition-colors scroll-mt-24",
                          isHighlighted && "bg-accent-soft/45"
                        )}
                      >
                        <td className="py-3.5 px-4 max-w-xs">
                          <div className="flex items-center gap-2.5">
                            <span className="font-mono text-[11px] text-ink-soft w-5">
                              {String(idx + 1).padStart(2, "0")}
                            </span>
                            <span
                              className={cn(
                                "w-2 h-2 rounded-full shrink-0",
                                m.status === "in_progress"
                                  ? "bg-coral animate-led-breathe"
                                  : m.status === "upcoming"
                                  ? "bg-accent"
                                  : "bg-brass"
                              )}
                            />
                            <span className="font-semibold text-sm truncate">{m.title}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 font-mono text-xs text-accent font-semibold">
                          {m.roomId}
                        </td>
                        <td className="py-3.5 px-4 font-mono text-xs tabular-nums text-ink-soft">
                          {m.departureHHMM}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2">
                            <Avatar className="w-6 h-6 border border-line">
                              {m.host.avatar ? <AvatarImage src={m.host.avatar} alt={m.host.name} /> : null}
                              <AvatarFallback className="text-[9px] font-bold bg-accent-soft text-accent">
                                {getInitials(m.host.name)}
                              </AvatarFallback>
                            </Avatar>
                            <span className="text-xs text-ink-soft font-medium">{m.host.name}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          {m.status === "in_progress" && (
                            <Badge variant="live">{isVietnamese ? "Đang họp" : "In session"}</Badge>
                          )}
                          {m.status === "upcoming" && (
                            <Badge variant="accent">{isVietnamese ? "Sắp tới" : "Scheduled"}</Badge>
                          )}
                          {m.status === "completed" && (
                            <Badge variant="warning">{isVietnamese ? "Đã kết thúc" : "Ended"}</Badge>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => handleCopy(m.roomId)}
                              aria-label={isVietnamese ? "Sao chép liên kết" : "Copy link"}
                              className="p-1.5 rounded-lg border border-line hover:bg-paper-deep text-ink-soft hover:text-accent transition-colors cursor-pointer"
                            >
                              {copiedId === m.roomId ? (
                                <Check className="w-3.5 h-3.5 text-moss" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>
                            <Link href={`/join?room=${encodeURIComponent(m.roomId)}`}>
                              <Button
                                size="sm"
                                variant={m.status === "in_progress" ? "live" : "accent"}
                                className="h-7 px-3 text-xs gap-1"
                              >
                                <Video className="w-3 h-3" />
                                <span>{isVietnamese ? "Vào" : "Join"}</span>
                              </Button>
                            </Link>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      <CreateMeetingDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        onSuccess={fetchMeetings}
      />
    </div>
  );
}
