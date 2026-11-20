"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import NumberFlow from "@number-flow/react";
import { toast } from "sonner";
import {
  Plus,
  Search,
  Copy,
  Check,
  ArrowRight,
  LayoutGrid,
  List,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { MagneticButton } from "@/components/ui/magnetic-button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { CreateMeetingDialog } from "@/components/shared/create-meeting-dialog";
import { MeetingTicket } from "@/components/meetings/meeting-ticket";
import { SplitFlapBoard } from "@/components/meetings/split-flap-board";
import { StationTimeline } from "@/components/meetings/station-timeline";
import { TicketSkeleton } from "@/components/meetings/ticket-skeleton";
import { StationEmptyState } from "@/components/meetings/station-empty-state";
import {
  StationMeeting,
  getStationFallbackMeetings,
  mapApiMeetingToStation,
} from "@/lib/station-data";
import {
  EDITORIAL_SPRING,
  TRANSITION_MICRO,
  hasPlayedSessionIntro,
  markSessionIntroPlayed,
  useMotionBudget,
} from "@/lib/motion";
import { navigateWithStationWipe } from "@/lib/station-transition";
import { getInitials, cn } from "@/lib/utils";
import { meetingApi, ApiMeeting } from "@/lib/api";
import { useLanguage } from "@/lib/i18n";

const IS_DEV = process.env.NODE_ENV === "development";
const INTRO_SESSION_KEY = "meetspace:meetings-station-intro";

export default function MeetingsPage() {
  const router = useRouter();
  const budget = useMotionBudget();
  const { t, isVietnamese } = useLanguage();

  const headingRef = React.useRef<HTMLHeadingElement | null>(null);
  const boardWrapRef = React.useRef<HTMLDivElement | null>(null);
  const collectionRef = React.useRef<HTMLDivElement | null>(null);
  const flipStateRef = React.useRef<unknown>(null);

  const [search, setSearch] = React.useState("");
  const [tab, setTab] = React.useState<"all" | "upcoming" | "in_progress" | "completed">("all");
  const [viewMode, setViewMode] = React.useState<"cards" | "table">("cards");
  const [hoveredRoomId, setHoveredRoomId] = React.useState<string | null>(null);
  const [createOpen, setCreateOpen] = React.useState(false);
  const [copiedId, setCopiedId] = React.useState<string | null>(null);

  const [meetings, setMeetings] = React.useState<StationMeeting[]>(() =>
    getStationFallbackMeetings(true)
  );
  const [isDbConnected, setIsDbConnected] = React.useState(false);
  const [isLoading, setIsLoading] = React.useState(false);

  const fetchAndSetMeetings = React.useCallback(async () => {
    try {
      const res = await meetingApi.getMeetings({ size: 50 });
      if (res && res.content && res.content.length > 0) {
        const mapped = res.content.map((m: ApiMeeting, index: number) =>
          mapApiMeetingToStation(m, index, isVietnamese)
        );
        setMeetings(mapped);
        setIsDbConnected(true);
      } else {
        setMeetings(getStationFallbackMeetings(isVietnamese, Date.now()));
        setIsDbConnected(true);
      }
    } catch {
      setMeetings(getStationFallbackMeetings(isVietnamese, Date.now()));
      setIsDbConnected(false);
    }
  }, [isVietnamese]);

  const loadMeetings = React.useCallback(async () => {
    setIsLoading(true);
    try {
      await fetchAndSetMeetings();
    } finally {
      setIsLoading(false);
    }
  }, [fetchAndSetMeetings]);

  React.useEffect(() => {
    let active = true;
    meetingApi
      .getMeetings({ size: 50 })
      .then((res) => {
        if (!active) return;
        if (res && res.content && res.content.length > 0) {
          setMeetings(
            res.content.map((m: ApiMeeting, index: number) =>
              mapApiMeetingToStation(m, index, isVietnamese)
            )
          );
          setIsDbConnected(true);
        } else {
          setMeetings(getStationFallbackMeetings(isVietnamese, Date.now()));
          setIsDbConnected(true);
        }
      })
      .catch(() => {
        if (!active) return;
        setMeetings(getStationFallbackMeetings(isVietnamese, Date.now()));
        setIsDbConnected(false);
      });
    return () => {
      active = false;
    };
  }, [isVietnamese]);

  // 5.1 Intro Timeline (GSAP + SplitText, ~1.4s on first session visit only)
  React.useEffect(() => {
    if (budget === "none") return;
    const alreadyPlayed = hasPlayedSessionIntro(INTRO_SESSION_KEY);
    let cancelled = false;
    let ctxRevert: (() => void) | null = null;

    if (alreadyPlayed || budget === "reduced") {
      // Gentle return-visit fade without heavy SplitText
      import("gsap")
        .then(({ gsap }) => {
          if (cancelled || !headingRef.current) return;
          const ctx = gsap.context(() => {
            gsap.fromTo(
              [headingRef.current, boardWrapRef.current],
              { opacity: 0, y: 10 },
              { opacity: 1, y: 0, duration: 0.35, stagger: 0.06, ease: "power2.out", clearProps: "transform" }
            );
          });
          ctxRevert = () => ctx.revert();
        })
        .catch(() => {});
      return () => {
        cancelled = true;
        if (ctxRevert) ctxRevert();
      };
    }

    Promise.all([import("gsap"), import("gsap/SplitText")])
      .then(([{ gsap }, { SplitText }]) => {
        if (cancelled || !headingRef.current) return;
        gsap.registerPlugin(SplitText);
        markSessionIntroPlayed(INTRO_SESSION_KEY);

        const ctx = gsap.context(() => {
          const split = SplitText.create(headingRef.current!, {
            type: "words",
            mask: "words",
          });

          const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
          tl.from(split.words, {
            yPercent: 110,
            opacity: 0,
            duration: 0.55,
            stagger: 0.06,
          });

          if (boardWrapRef.current) {
            tl.from(
              boardWrapRef.current,
              {
                opacity: 0,
                y: 18,
                duration: 0.45,
                clearProps: "transform",
              },
              "-=0.25"
            );
          }

          const ticketEls = collectionRef.current?.querySelectorAll("[data-ticket-slot]");
          if (ticketEls && ticketEls.length > 0) {
            tl.from(
              ticketEls,
              {
                opacity: 0,
                y: 28,
                rotate: -1.5,
                duration: 0.55,
                stagger: 0.08,
                clearProps: "transform",
              },
              "-=0.2"
            );
          }
        });

        ctxRevert = () => ctx.revert();
      })
      .catch(() => {});

    return () => {
      cancelled = true;
      if (ctxRevert) ctxRevert();
    };
  }, [budget]);

  // 5.3b GSAP Flip on viewMode switch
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

  const filteredMeetings = meetings.filter((m) => {
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      m.title.toLowerCase().includes(q) ||
      m.roomId.toLowerCase().includes(q) ||
      m.host.name.toLowerCase().includes(q);

    if (!matchesSearch) return false;
    if (tab === "all") return true;
    return m.status === tab;
  });

  const handleCopy = (roomId: string) => {
    const link =
      typeof window !== "undefined"
        ? `${window.location.origin}/meeting/${roomId}`
        : `/meeting/${roomId}`;
    navigator.clipboard.writeText(link);
    setCopiedId(roomId);
    toast(isVietnamese ? "Đã chép đường dẫn phòng." : "Room link copied.", {
      description: `CHUYẾN ${roomId.toUpperCase()}`,
    });
    window.setTimeout(() => setCopiedId(null), 2000);
  };

  const handleBoardTrain = (roomId: string, cardEl: HTMLElement | null) => {
    const targetUrl = `/join?room=${encodeURIComponent(roomId)}`;
    navigateWithStationWipe(targetUrl, (url) => router.push(url), cardEl);
  };

  const handleTimelineSelect = (roomId: string) => {
    setHoveredRoomId(roomId);
    const el = document.querySelector(`[data-meeting-ticket="${roomId}"]`) as HTMLElement | null;
    if (el) {
      window.dispatchEvent(new CustomEvent("meetspace:scroll-to", { detail: { target: el } }));
    }
  };

  return (
    <div className="px-4 md:px-8 py-7 max-w-7xl mx-auto space-y-6">
      {/* Page Header — Asymmetric Editorial Dispatch */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 pb-5 border-b border-line">
        <div className="space-y-2.5 max-w-3xl">
          <div className="flex items-center gap-3 flex-wrap">
            <span className="font-mono text-[11px] uppercase tracking-widest text-ink-soft">
              {isVietnamese ? "NHÀ GA HỌP · SÂN GA 01" : "MEETING STATION · PLATFORM 01"}
            </span>

            {IS_DEV && isDbConnected ? (
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-sm font-mono text-[11px] uppercase tracking-wider bg-paper-deep text-ink border border-ink/30">
                <span className="w-2 h-2 rounded-full bg-moss" />
                <span>
                  {t.dbConnectedBadge} ({meetings.length})
                </span>
              </span>
            ) : (
              <span
                className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-ink-soft"
                title={isVietnamese ? "Đã đồng bộ" : "Synced"}
              >
                <span className="w-2 h-2 rounded-full bg-moss" />
                <span className="sr-only">
                  {isVietnamese ? "Đã đồng bộ" : "Synced"}
                </span>
              </span>
            )}
          </div>

          <h1
            ref={headingRef}
            className="font-editorial text-[clamp(2.5rem,5.2vw,4.5rem)] font-medium text-ink leading-[1.08] tracking-[-0.025em]"
          >
            {isVietnamese ? (
              <>
                Danh sách <em className="italic text-accent font-normal">cuộc họp</em>
              </>
            ) : (
              <>
                Station <em className="italic text-accent font-normal">dispatch</em>
              </>
            )}
          </h1>

          <p className="text-sm text-ink-soft max-w-xl leading-relaxed">
            {isVietnamese
              ? "Bảng giờ các chuyến họp đang chạy, sắp khởi hành và đã cập bến trong ngày."
              : "Live timetable of active departures, boarding rooms, and completed sessions."}
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start lg:self-end">
          <Button
            variant="outline"
            size="sm"
            onClick={loadMeetings}
            disabled={isLoading}
            className="flex items-center gap-1.5 text-xs h-9"
            title={isVietnamese ? "Cập nhật bảng giờ" : "Refresh timetable"}
          >
            <RefreshCw
              className={cn("w-3.5 h-3.5", isLoading && "animate-spin")}
              strokeWidth={1.5}
            />
            <span className="hidden sm:inline">{t.refresh}</span>
          </Button>

          <MagneticButton>
            <Button
              variant="accent"
              onClick={() => setCreateOpen(true)}
              className="flex items-center gap-1.5 text-xs h-9 px-4"
            >
              <Plus className="w-4 h-4" strokeWidth={1.5} />
              <span>{isVietnamese ? "Mở phòng mới" : t.newMeeting}</span>
            </Button>
          </MagneticButton>
        </div>
      </div>

      {/* 5.2 Station Split-Flap Timetable (Top 3 Nearest Trips) */}
      <div ref={boardWrapRef}>
        <SplitFlapBoard meetings={meetings} isVietnamese={isVietnamese} />
      </div>

      {/* 5.5 Today's 24h Station Timeline Ruler */}
      <StationTimeline
        meetings={meetings}
        isVietnamese={isVietnamese}
        hoveredRoomId={hoveredRoomId}
        onHoverRoom={setHoveredRoomId}
        onSelectRoom={handleTimelineSelect}
      />

      {/* 5.4 Control Bar: Page Filter + Motion layoutId Tabs + GSAP Flip View Switcher */}
      <div className="bg-paper border border-ink rounded-sm shadow-hard-sm p-3.5 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3.5">
        <div className="relative flex-1 max-w-md">
          <Search
            className="w-4 h-4 text-ink-soft absolute left-3 top-1/2 -translate-y-1/2"
            strokeWidth={1.5}
          />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              isVietnamese
                ? "Lọc nhanh theo tên chuyến, mã phòng hoặc chủ trì..."
                : "Filter by trip title, room code, or host..."
            }
            className="pl-9 bg-paper-deep/45 border-line focus-visible:border-ink text-xs h-9"
          />
        </div>

        <div className="flex items-center gap-2.5 overflow-x-auto pb-1 md:pb-0">
          <div
            role="tablist"
            aria-label={isVietnamese ? "Lọc trạng thái chuyến họp" : "Filter meeting status"}
            className="flex items-center gap-1 bg-paper-deep p-1 border border-line rounded-sm shrink-0"
          >
            {[
              { id: "all" as const, label: t.allFilter, count: counts.all },
              {
                id: "in_progress" as const,
                label: isVietnamese ? "Đang đi" : "In Transit",
                count: counts.in_progress,
              },
              {
                id: "upcoming" as const,
                label: isVietnamese ? "Sắp khởi hành" : "Boarding",
                count: counts.upcoming,
              },
              {
                id: "completed" as const,
                label: isVietnamese ? "Đã đến" : "Arrived",
                count: counts.completed,
              },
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
                    "editorial-focus relative px-3 py-1.5 text-xs font-medium rounded-sm transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1.5",
                    active ? "text-accent-ink" : "text-ink-soft hover:text-ink"
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="station-filter-pill"
                      transition={EDITORIAL_SPRING}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-sm bg-accent border border-ink shadow-[1px_1px_0_0_var(--shadow-ink)]"
                    />
                  )}
                  <span className="relative z-10">{item.label}</span>
                  <span className="relative z-10 font-mono text-[10px] opacity-85 tabular-nums">
                    (<NumberFlow value={item.count} />)
                  </span>
                </button>
              );
            })}
          </div>

          <div className="hidden sm:flex items-center gap-1 bg-paper-deep p-1 border border-line rounded-sm shrink-0">
            <button
              type="button"
              onClick={() => switchViewMode("cards")}
              className={cn(
                "editorial-focus p-1.5 rounded-sm transition-colors cursor-pointer",
                viewMode === "cards"
                  ? "bg-paper text-ink border border-ink shadow-[1px_1px_0_0_var(--shadow-ink)]"
                  : "text-ink-soft hover:text-ink border border-transparent"
              )}
              aria-label={isVietnamese ? "Xem dạng vé" : "Ticket view"}
              title={isVietnamese ? "Dạng vé" : "Tickets"}
            >
              <LayoutGrid className="w-4 h-4" strokeWidth={1.5} />
            </button>
            <button
              type="button"
              onClick={() => switchViewMode("table")}
              className={cn(
                "editorial-focus p-1.5 rounded-sm transition-colors cursor-pointer",
                viewMode === "table"
                  ? "bg-paper text-ink border border-ink shadow-[1px_1px_0_0_var(--shadow-ink)]"
                  : "text-ink-soft hover:text-ink border border-transparent"
              )}
              aria-label={isVietnamese ? "Xem dạng bảng giờ" : "List view"}
              title={isVietnamese ? "Dạng bảng" : "Table"}
            >
              <List className="w-4 h-4" strokeWidth={1.5} />
            </button>
          </div>
        </div>
      </div>

      {/* Loading Skeleton or Empty State or Content */}
      <div ref={collectionRef}>
        {isLoading ? (
          <TicketSkeleton count={6} />
        ) : filteredMeetings.length === 0 ? (
          <StationEmptyState
            isVietnamese={isVietnamese}
            hasFilter={Boolean(search.trim()) || tab !== "all"}
            onClearFilter={() => {
              setSearch("");
              setTab("all");
            }}
            onCreateClick={() => setCreateOpen(true)}
          />
        ) : viewMode === "cards" ? (
          <motion.div
            layout={budget !== "none"}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pb-4"
          >
            <AnimatePresence mode="popLayout">
              {filteredMeetings.map((m) => (
                <motion.div
                  key={m.id}
                  data-ticket-slot
                  data-flip-id={`trip-${m.id}`}
                  layout={budget !== "none" ? "position" : false}
                  initial={budget === "none" ? false : { opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={budget === "none" ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
                  transition={TRANSITION_MICRO}
                >
                  <MeetingTicket
                    meeting={m}
                    isVietnamese={isVietnamese}
                    isHighlighted={hoveredRoomId === m.roomId}
                    onCopyLink={handleCopy}
                    isCopied={copiedId === m.roomId}
                    onBoardTrain={handleBoardTrain}
                  />
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>
        ) : (
          <div className="bg-paper border border-ink rounded-sm shadow-hard overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-paper-deep text-ink-soft border-b border-line font-mono text-[11px] uppercase tracking-wider">
                  <tr>
                    <th className="py-3.5 px-5">{isVietnamese ? "Khởi hành" : "Departure"}</th>
                    <th className="py-3.5 px-5">{isVietnamese ? "Số hiệu" : "Train No."}</th>
                    <th className="py-3.5 px-5">{isVietnamese ? "Tên chuyến" : "Session"}</th>
                    <th className="py-3.5 px-5">{isVietnamese ? "Điều phối" : "Host"}</th>
                    <th className="py-3.5 px-5">{isVietnamese ? "Trạng thái" : "Status"}</th>
                    <th className="py-3.5 px-5 text-right">{isVietnamese ? "Thao tác" : "Actions"}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line text-ink">
                  {filteredMeetings.map((m) => (
                    <tr
                      key={m.id}
                      data-flip-id={`trip-${m.id}`}
                      data-meeting-ticket={m.roomId}
                      onMouseEnter={() => setHoveredRoomId(m.roomId)}
                      onMouseLeave={() => setHoveredRoomId(null)}
                      className={cn(
                        "hover:bg-paper-deep/55 transition-colors",
                        hoveredRoomId === m.roomId && "bg-accent/5"
                      )}
                    >
                      <td className="py-3.5 px-5 font-mono font-medium tabular-nums">
                        {m.departureHHMM}
                      </td>
                      <td className="py-3.5 px-5 font-mono text-[11px] uppercase tracking-wider text-ink">
                        CHUYẾN {m.roomId.toUpperCase()}
                      </td>
                      <td className="py-3.5 px-5 font-editorial text-sm font-medium max-w-xs truncate">
                        {m.title}
                      </td>
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-2">
                          <Avatar className="w-6 h-6 border border-ink/40">
                            {m.host.avatar ? <AvatarImage src={m.host.avatar} alt={m.host.name} /> : null}
                            <AvatarFallback className="text-[9px] font-mono bg-paper-deep text-ink">
                              {getInitials(m.host.name)}
                            </AvatarFallback>
                          </Avatar>
                          <span>{m.host.name}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-5">
                        {m.status === "in_progress" && (
                          <Badge variant="live">{isVietnamese ? "Đang đi" : "In Transit"}</Badge>
                        )}
                        {m.status === "upcoming" && (
                          <Badge variant="accent">{isVietnamese ? "Sắp khởi hành" : "Boarding"}</Badge>
                        )}
                        {m.status === "completed" && (
                          <Badge variant="secondary">{isVietnamese ? "Đã đến" : "Arrived"}</Badge>
                        )}
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => handleCopy(m.roomId)}
                            aria-label={isVietnamese ? "Sao chép link" : "Copy link"}
                            className="editorial-focus p-1.5 rounded-sm border border-line hover:border-ink text-ink-soft hover:text-ink transition-colors cursor-pointer"
                          >
                            {copiedId === m.roomId ? (
                              <Check className="w-3.5 h-3.5 text-moss" strokeWidth={1.5} />
                            ) : (
                              <Copy className="w-3.5 h-3.5" strokeWidth={1.5} />
                            )}
                          </button>
                          <Link
                            href={`/join?room=${encodeURIComponent(m.roomId)}`}
                            onClick={(e) => {
                              e.preventDefault();
                              handleBoardTrain(m.roomId, null);
                            }}
                          >
                            <Button
                              size="sm"
                              variant={m.status === "in_progress" ? "accent" : "outline"}
                              className="h-7 text-xs gap-1"
                            >
                              <span>{isVietnamese ? "Lên tàu" : "Board"}</span>
                              <ArrowRight className="w-3 h-3" strokeWidth={1.5} />
                            </Button>
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      <CreateMeetingDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        onSuccess={loadMeetings}
      />
    </div>
  );
}
