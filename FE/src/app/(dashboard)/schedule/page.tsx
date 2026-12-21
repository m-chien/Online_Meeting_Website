"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight, Plus, Users, XCircle, Calendar as CalendarIcon, Clock, UserPlus, Check } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { meetingApi, friendApi, ApiMeeting, type ApiFriendRelation } from "@/lib/api";
import { Meeting } from "@/types";
import { useLanguage } from "@/lib/i18n";
import { useActiveMeeting } from "@/lib/active-meeting";
import {
  getDefaultScheduleSlot,
  getTodayDateInputValue,
  validateScheduleSlot,
} from "@/lib/utils";

interface ScheduledEventItem extends Meeting {
  dateKey: string; // YYYY-MM-DD local
}

function toLocalDateKey(iso?: string | null): string {
  if (!iso) return getTodayDateInputValue();
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return getTodayDateInputValue();
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
}

function computeDurationLabel(startIso?: string | null, endIso?: string | null, isVietnamese = true): string {
  if (!startIso || !endIso) return isVietnamese ? "60 phút" : "60m";
  const diff = Math.round((new Date(endIso).getTime() - new Date(startIso).getTime()) / 60_000);
  if (!Number.isFinite(diff) || diff <= 0) return isVietnamese ? "60 phút" : "60m";
  const h = Math.floor(diff / 60);
  const m = diff % 60;
  if (h > 0 && m > 0) return isVietnamese ? `${h} giờ ${m} phút` : `${h}h ${m}m`;
  if (h > 0) return isVietnamese ? `${h} giờ` : `${h}h`;
  return isVietnamese ? `${diff} phút` : `${diff}m`;
}

export default function SchedulePage() {
  const router = useRouter();
  const { t, isVietnamese } = useLanguage();
  const { isBlockedFromAction, notifyBlocked } = useActiveMeeting();
  const todayStr = getTodayDateInputValue();
  const nowDate = React.useMemo(() => new Date(), []);

  const [viewMode, setViewMode] = React.useState<"month" | "week" | "day">("month");
  const [viewYear, setViewYear] = React.useState(nowDate.getFullYear());
  const [viewMonth, setViewMonth] = React.useState(nowDate.getMonth()); // 0-indexed
  const [selectedDate, setSelectedDate] = React.useState(todayStr);
  const [scheduleDialogOpen, setScheduleDialogOpen] = React.useState(false);

  const defaultSlot = React.useMemo(() => getDefaultScheduleSlot(), []);
  const [title, setTitle] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [date, setDate] = React.useState(defaultSlot.date);
  const [startTime, setStartTime] = React.useState(defaultSlot.startTime);
  const [endTime, setEndTime] = React.useState(defaultSlot.endTime);
  const [participantsInput, setParticipantsInput] = React.useState("");
  const [friends, setFriends] = React.useState<ApiFriendRelation[]>([]);
  const [friendPickerOpen, setFriendPickerOpen] = React.useState(false);
  const [password, setPassword] = React.useState("");
  const [visibility, setVisibility] = React.useState<"public" | "team" | "private">("team");
  const [formError, setFormError] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [scheduledList, setScheduledList] = React.useState<ScheduledEventItem[]>([]);

  const loadMeetings = React.useCallback(() => {
    meetingApi
      .getMeetings({ size: 80, scope: "mine" })
      .then((res) => {
        if (res?.content) {
          const mapped: ScheduledEventItem[] = res.content
            .filter((m: ApiMeeting) => m.status !== "CANCELLED")
            .map((m: ApiMeeting) => {
              const targetIso = m.scheduledStartAt || m.startedAt || m.createdAt;
              return {
                id: m.id,
                roomId: m.meetingCode,
                title: m.title,
                description: m.description || "",
                dateKey: toLocalDateKey(targetIso),
                host: {
                  id: m.host?.id || "user-current",
                  name: m.host?.fullName || (isVietnamese ? "Chủ phòng" : "Host"),
                  email: m.host?.email || "",
                },
                startTime: targetIso
                  ? new Date(targetIso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false })
                  : "10:00",
                endTime: m.scheduledEndAt
                  ? new Date(m.scheduledEndAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false })
                  : "11:00",
                duration:
                  m.meetingType === "INSTANT"
                    ? isVietnamese
                      ? "Trực tiếp"
                      : "Live"
                    : computeDurationLabel(m.scheduledStartAt, m.scheduledEndAt, isVietnamese),
                status: (m.status === "LIVE"
                  ? "in_progress"
                  : m.status === "ENDED"
                  ? "completed"
                  : "upcoming") as "upcoming" | "in_progress" | "completed",
                meetingLink: `/meeting/${m.meetingCode}`,
                participants: [
                  {
                    id: m.host?.id || "u1",
                    name: m.host?.fullName || (isVietnamese ? "Chủ phòng" : "Host"),
                    email: m.host?.email || "",
                    role: "Host" as const,
                    isMuted: false,
                    isCameraOff: false,
                  },
                ],
              };
            });
          setScheduledList(mapped);
        }
      })
      .catch(() => {});
  }, [isVietnamese]);

  React.useEffect(() => {
    loadMeetings();
    const timer = window.setInterval(loadMeetings, 20_000);
    return () => window.clearInterval(timer);
  }, [loadMeetings]);

  React.useEffect(() => {
    if (!scheduleDialogOpen) return;
    friendApi
      .getOverview()
      .then((ov) => {
        if (ov?.friends) setFriends(ov.friends);
      })
      .catch(() => {});
  }, [scheduleDialogOpen]);

  const toggleFriendEmailInSchedule = (email: string) => {
    const cleaned = email.trim().toLowerCase();
    if (!cleaned) return;
    const current = participantsInput
      .split(/[,;\s]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    const exists = current.some((e) => e.toLowerCase() === cleaned);
    const next = exists
      ? current.filter((e) => e.toLowerCase() !== cleaned)
      : [...current, email.trim()];
    setParticipantsInput(next.join(", "));
  };

  const handleJoinLiveSchedule = (roomId: string) => {
    if (isBlockedFromAction(roomId)) {
      notifyBlocked(isVietnamese);
      return;
    }
    router.push(`/meeting/${encodeURIComponent(roomId)}`);
  };

  const openScheduleModalForDate = (targetDateKey?: string) => {
    if (isBlockedFromAction()) {
      notifyBlocked(isVietnamese);
      return;
    }
    const freshSlot = getDefaultScheduleSlot();
    const chosen = targetDateKey && targetDateKey >= todayStr ? targetDateKey : freshSlot.date;
    setDate(chosen);
    setStartTime(freshSlot.startTime);
    setEndTime(freshSlot.endTime);
    setFormError(null);
    setScheduleDialogOpen(true);
  };

  const handleCreateScheduledMeeting = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (isBlockedFromAction()) {
      notifyBlocked(isVietnamese);
      setScheduleDialogOpen(false);
      return;
    }

    if (!title.trim()) {
      setFormError(isVietnamese ? "Vui lòng nhập tiêu đề cuộc họp." : "Please enter a meeting title.");
      return;
    }

    const slotCheck = validateScheduleSlot(date, startTime, endTime, isVietnamese);
    if (!slotCheck.valid) {
      setFormError(slotCheck.message);
      return;
    }

    setIsSubmitting(true);
    try {
      const apiVisibility =
        visibility === "public" ? "PUBLIC" : visibility === "private" ? "RESTRICTED" : "LINK_ACCESS";

      const created = await meetingApi.createScheduledMeeting({
        title: title.trim(),
        description: description.trim() || undefined,
        scheduledStartAt: slotCheck.start.toISOString(),
        scheduledEndAt: slotCheck.end.toISOString(),
        visibility: apiVisibility,
        meetingPassword: password.trim() || undefined,
        waitingRoomEnabled: true,
        allowGuest: true,
        allowChat: true,
        allowScreenShare: true,
        allowRecording: true,
      });

      const emails = participantsInput
        .split(/[,;\s]+/)
        .map((s) => s.trim())
        .filter((s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s));

      let invitedCount = 0;
      if (emails.length > 0) {
        const origin = typeof window !== "undefined" ? window.location.origin : "http://localhost:3000";
        const joinUrl = `${origin}/meeting/${created.meetingCode}`;
        const results = await Promise.allSettled(
          emails.map((emailAddr) => meetingApi.inviteByEmail(created.id, emailAddr, joinUrl))
        );
        invitedCount = results.filter((r) => r.status === "fulfilled").length;
      }

      const newMeeting: ScheduledEventItem = {
        id: created.id,
        roomId: created.meetingCode,
        title: created.title,
        description: created.description || "",
        dateKey: date,
        host: {
          id: created.host?.id || "user-current",
          name: created.host?.fullName || (isVietnamese ? "Bạn" : "You"),
          email: created.host?.email || "",
        },
        startTime,
        endTime,
        duration: slotCheck.durationLabel,
        status: "upcoming",
        meetingLink: `/meeting/${created.meetingCode}`,
        participants: [
          {
            id: "u1",
            name: created.host?.fullName || (isVietnamese ? "Bạn" : "You"),
            email: created.host?.email || "",
            role: "Host" as const,
            isMuted: false,
            isCameraOff: false,
          },
        ],
      };

      setScheduledList((prev) => [newMeeting, ...prev]);
      setSelectedDate(date);
      setScheduleDialogOpen(false);
      setTitle("");
      setDescription("");
      setPassword("");
      setParticipantsInput("");

      toast.success(
        invitedCount > 0
          ? isVietnamese
            ? `Đã lưu lịch họp (${created.meetingCode}) và gửi ${invitedCount} email mời. Phòng sẽ tự mở đúng giờ.`
            : `Meeting scheduled (${created.meetingCode}) with ${invitedCount} invitation(s). The room will open at its start time.`
          : isVietnamese
          ? `Đã lưu lịch họp (${created.meetingCode}). Phòng sẽ tự mở đúng giờ.`
          : `Meeting scheduled (${created.meetingCode}). The room will open at its start time.`
      );
    } catch (err) {
      const msg =
        err instanceof Error && err.message
          ? err.message
          : isVietnamese
          ? "Không thể tạo lịch họp. Vui lòng kiểm tra kết nối máy chủ."
          : "Could not schedule meeting. Please check backend connection.";
      setFormError(msg);
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancelScheduled = async (meetingId: string, meetingTitle: string) => {
    try {
      await meetingApi.cancelMeeting(meetingId);
      setScheduledList((prev) => prev.filter((item) => item.id !== meetingId));
      toast.success(
        isVietnamese ? `Đã hủy lịch: ${meetingTitle}` : `Cancelled: ${meetingTitle}`
      );
    } catch (err) {
      toast.error(
        err instanceof Error && err.message
          ? err.message
          : isVietnamese
          ? "Không thể hủy lịch họp này."
          : "Could not cancel meeting."
      );
    }
  };

  const handlePrevPeriod = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextPeriod = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleJumpToday = () => {
    const now = new Date();
    setViewYear(now.getFullYear());
    setViewMonth(now.getMonth());
    setSelectedDate(getTodayDateInputValue());
  };

  // Calendar math for current viewYear & viewMonth
  const firstDayOfMonth = new Date(viewYear, viewMonth, 1).getDay(); // 0=Sun..6=Sat
  const totalDaysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const leadingEmptyDays = Array.from({ length: firstDayOfMonth }, (_, i) => i);
  const daysInMonth = Array.from({ length: totalDaysInMonth }, (_, i) => i + 1);

  const weekDays = React.useMemo(
    () =>
      isVietnamese
        ? ["CN", "T2", "T3", "T4", "T5", "T6", "T7"]
        : ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
    [isVietnamese]
  );

  const monthHeading = isVietnamese
    ? `Tháng ${viewMonth + 1}, ${viewYear}`
    : new Date(viewYear, viewMonth, 1).toLocaleDateString("en-US", {
        month: "long",
        year: "numeric",
      });

  // Group events by YYYY-MM-DD
  const eventsByDate = React.useMemo(() => {
    const map = new Map<string, ScheduledEventItem[]>();
    for (const ev of scheduledList) {
      const list = map.get(ev.dateKey) || [];
      list.push(ev);
      map.set(ev.dateKey, list);
    }
    return map;
  }, [scheduledList]);

  // Week view dates around selectedDate
  const selectedWeekDays = React.useMemo(() => {
    const base = new Date(`${selectedDate}T00:00:00`);
    const safeBase = Number.isNaN(base.getTime()) ? new Date() : base;
    const dayOfWeek = safeBase.getDay();
    const startOfWeek = new Date(safeBase);
    startOfWeek.setDate(safeBase.getDate() - dayOfWeek);
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(startOfWeek);
      d.setDate(startOfWeek.getDate() + i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      return {
        dateKey: key,
        dayNum: d.getDate(),
        monthNum: d.getMonth() + 1,
        label: weekDays[i],
      };
    });
  }, [selectedDate, weekDays]);

  const selectedDayEvents = eventsByDate.get(selectedDate) || [];
  const formattedSelectedDate = selectedDate.split("-").reverse().join("/");

  return (
    <div className="px-4 md:px-8 py-6 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-accent-soft text-accent border border-accent/20 flex items-center justify-center shrink-0">
            <CalendarIcon className="w-5 h-5" />
          </div>
          <div className="space-y-0.5">
            <h1 className="text-2xl font-extrabold text-ink tracking-tight">
              {t.schedulePageTitle}
            </h1>
            <p className="text-sm text-ink-soft">{t.schedulePageSubtitle}</p>
          </div>
        </div>

        <Button
          variant="accent"
          size="sm"
          onClick={() => openScheduleModalForDate(selectedDate)}
          className="gap-1.5 h-9 px-4 self-start sm:self-center"
        >
          <Plus className="w-4 h-4" />
          <span>{t.scheduleForLater}</span>
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="studio-card rounded-2xl lg:col-span-8 p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-line">
            <div className="flex items-center gap-3 flex-wrap">
              <h2 className="text-lg font-semibold text-ink">{monthHeading}</h2>
              <div className="bg-paper-deep border border-line flex items-center gap-0.5 p-0.5 rounded-lg">
                <button
                  type="button"
                  onClick={handlePrevPeriod}
                  aria-label="Tháng trước"
                  className="p-1.5 rounded-md text-ink-soft hover:text-ink hover:bg-paper transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleJumpToday}
                  className="px-2.5 py-1 text-xs font-medium text-ink-soft hover:text-ink hover:bg-paper rounded-md transition-colors cursor-pointer"
                >
                  {isVietnamese ? "Hôm nay" : "Today"}
                </button>
                <button
                  type="button"
                  onClick={handleNextPeriod}
                  aria-label="Tháng sau"
                  className="p-1.5 rounded-md text-ink-soft hover:text-ink hover:bg-paper transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="bg-paper-deep border border-line flex p-1 rounded-lg self-start sm:self-auto">
              {[
                { id: "month" as const, label: isVietnamese ? "Tháng" : "Month" },
                { id: "week" as const, label: isVietnamese ? "Tuần" : "Week" },
                { id: "day" as const, label: isVietnamese ? "Ngày" : "Day" },
              ].map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => setViewMode(mode.id)}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    viewMode === mode.id
                      ? "bg-paper text-ink shadow-xs"
                      : "text-ink-soft hover:text-ink"
                  }`}
                >
                  {mode.label}
                </button>
              ))}
            </div>
          </div>

          {viewMode === "month" && (
            <>
              <div className="grid grid-cols-7 gap-1 text-center text-xs font-medium text-ink-soft pb-1">
                {weekDays.map((d) => (
                  <div key={d}>{d}</div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-2">
                {leadingEmptyDays.map((blank) => (
                  <div
                    key={`blank-${blank}`}
                    className="min-h-[76px] sm:min-h-[88px] rounded-lg bg-paper-deep/25 border border-line/50"
                    aria-hidden="true"
                  />
                ))}

                {daysInMonth.map((day) => {
                  const dateKey = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
                  const isToday = dateKey === todayStr;
                  const isSelected = dateKey === selectedDate;
                  const dayEvents = eventsByDate.get(dateKey) || [];

                  return (
                    <button
                      type="button"
                      key={dateKey}
                      onClick={() => setSelectedDate(dateKey)}
                      className={`min-h-[76px] sm:min-h-[88px] p-2 rounded-lg border transition-all text-xs flex flex-col justify-between text-left cursor-pointer ${
                        isSelected
                          ? "bg-accent/5 border-accent ring-1 ring-accent/25"
                          : isToday
                          ? "bg-paper border-accent/50"
                          : "bg-paper border-line hover:border-ink/25"
                      }`}
                    >
                      <div className="flex items-center justify-between w-full">
                        <span
                          className={`text-xs font-medium tabular-nums ${
                            isToday
                              ? "w-6 h-6 rounded-full bg-accent text-accent-ink flex items-center justify-center"
                              : "text-ink"
                          }`}
                        >
                          {day}
                        </span>
                        {dayEvents.length > 0 && !isToday && (
                          <span className="w-1.5 h-1.5 rounded-full bg-accent" />
                        )}
                      </div>

                      {dayEvents.length > 0 && (
                        <div className="mt-1 space-y-1 w-full">
                          {dayEvents.slice(0, 2).map((ev) => (
                            <div
                              key={ev.id}
                              className={`px-1.5 py-0.5 rounded text-[10px] truncate font-medium ${
                                ev.status === "in_progress"
                                  ? "bg-accent text-accent-ink"
                                  : "bg-paper-deep text-ink"
                              }`}
                            >
                              {ev.startTime} {ev.title}
                            </div>
                          ))}
                          {dayEvents.length > 2 && (
                            <div className="text-[10px] text-ink-soft pl-0.5">
                              +{dayEvents.length - 2}
                            </div>
                          )}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {viewMode === "week" && (
            <div className="grid grid-cols-1 sm:grid-cols-7 gap-2.5">
              {selectedWeekDays.map((wd) => {
                const dayEvents = eventsByDate.get(wd.dateKey) || [];
                const isSelected = wd.dateKey === selectedDate;
                const isToday = wd.dateKey === todayStr;

                return (
                  <div
                    key={wd.dateKey}
                    onClick={() => setSelectedDate(wd.dateKey)}
                    className={`min-h-[210px] p-3 rounded-lg border space-y-2.5 cursor-pointer transition-all ${
                      isSelected
                        ? "bg-accent/5 border-accent"
                        : "bg-paper border-line hover:border-ink/25"
                    }`}
                  >
                    <div className="flex items-center justify-between pb-2 border-b border-line">
                      <span className="text-xs font-medium text-ink-soft">{wd.label}</span>
                      <span
                        className={`text-xs font-medium px-1.5 py-0.5 rounded-md tabular-nums ${
                          isToday ? "bg-accent text-accent-ink" : "text-ink"
                        }`}
                      >
                        {wd.dayNum}/{wd.monthNum}
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      {dayEvents.length === 0 ? (
                        <p className="text-xs text-ink-soft/60">—</p>
                      ) : (
                        dayEvents.map((ev) => (
                          <Link
                            key={ev.id}
                            href={`/meeting/${ev.roomId}`}
                            onClick={(e) => e.stopPropagation()}
                            className="block p-1.5 rounded-md bg-paper-deep hover:bg-line/60 text-[11px] transition-colors"
                          >
                            <div className="text-accent font-mono text-[10px] font-medium">{ev.startTime}</div>
                            <div className="truncate text-ink font-medium">{ev.title}</div>
                          </Link>
                        ))
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {viewMode === "day" && (
            <div className="space-y-3">
              <div className="flex items-center justify-between pb-3 border-b border-line">
                <div className="flex items-center gap-2 text-sm font-medium text-ink">
                  <CalendarIcon className="w-4 h-4 text-accent" />
                  <span>{formattedSelectedDate}</span>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => openScheduleModalForDate(selectedDate)}
                  className="text-xs h-8"
                >
                  + {isVietnamese ? "Thêm lịch ngày này" : "Add on this date"}
                </Button>
              </div>

              {selectedDayEvents.length === 0 ? (
                <div className="py-12 text-center border border-dashed border-line rounded-xl bg-paper-deep/30 space-y-2">
                  <p className="text-sm text-ink-soft">
                    {isVietnamese
                      ? `Chưa có lịch họp nào trong ngày ${formattedSelectedDate}.`
                      : `No meetings scheduled for ${formattedSelectedDate}.`}
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {selectedDayEvents.map((item) => (
                    <div
                      key={item.id}
                      className="p-4 rounded-xl border border-line bg-paper-deep/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 text-xs">
                          <span className="font-mono text-accent font-medium">
                            {item.startTime} – {item.endTime}
                          </span>
                          <span className="font-mono text-ink-soft">· {item.roomId}</span>
                          <Badge variant={item.status === "in_progress" ? "live" : "outline"}>
                            {item.status === "in_progress" ? (isVietnamese ? "Đang diễn ra" : "Live") : item.duration}
                          </Badge>
                        </div>
                        <h4 className="text-sm font-semibold text-ink">{item.title}</h4>
                        {item.description && (
                          <p className="text-xs text-ink-soft">{item.description}</p>
                        )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {item.status === "upcoming" && (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => handleCancelScheduled(item.id, item.title)}
                            className="h-8 text-xs text-danger border-danger/30 hover:bg-danger/5"
                          >
                            <XCircle className="w-3.5 h-3.5 mr-1" />
                            {isVietnamese ? "Hủy lịch" : "Cancel"}
                          </Button>
                        )}
                        {item.status === "in_progress" ? (
                          <Button
                            type="button"
                            size="sm"
                            variant="live"
                            onClick={() => handleJoinLiveSchedule(item.roomId)}
                            className="h-8 text-xs"
                          >
                            {isVietnamese ? "Vào phòng" : "Join now"}
                          </Button>
                        ) : item.status === "upcoming" ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-paper border border-line text-[11px] font-medium text-ink-soft">
                            <Clock className="w-3 h-3 text-accent" />
                            {isVietnamese ? `Tự mở ${item.startTime}` : `Auto-opens ${item.startTime}`}
                          </span>
                        ) : (
                          <Link href="/history">
                            <Button type="button" size="sm" variant="outline" className="h-8 text-xs">
                              {isVietnamese ? "Xem lịch sử" : "History"}
                            </Button>
                          </Link>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="lg:col-span-4 space-y-5">
          <div className="studio-card rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-line">
              <div>
                <h3 className="text-base font-semibold text-ink">
                  {selectedDate === todayStr
                    ? isVietnamese
                      ? "Lịch hôm nay"
                      : "Today's schedule"
                    : isVietnamese
                    ? "Lịch ngày chọn"
                    : "Selected day"}
                </h3>
                <p className="text-xs text-ink-soft mt-0.5">{formattedSelectedDate}</p>
              </div>
              <Badge variant="accent">
                {selectedDayEvents.length} {isVietnamese ? "cuộc họp" : "events"}
              </Badge>
            </div>

            <div className="space-y-3">
              {selectedDayEvents.length === 0 ? (
                <div className="py-6 text-center space-y-2.5">
                  <p className="text-xs text-ink-soft">
                    {isVietnamese ? "Không có lịch họp trong ngày này." : "No scheduled meetings on this day."}
                  </p>
                  {selectedDate >= todayStr && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => openScheduleModalForDate(selectedDate)}
                      className="text-xs h-8"
                    >
                      + {isVietnamese ? "Đặt lịch ngày này" : "Schedule this day"}
                    </Button>
                  )}
                </div>
              ) : (
                selectedDayEvents.map((item) => (
                  <div
                    key={item.id}
                    className="p-4 rounded-xl border border-line bg-paper-deep/30 hover:border-ink/20 transition-colors"
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="font-mono text-xs font-medium text-accent flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        {item.startTime} – {item.endTime}
                      </span>
                      {item.status === "in_progress" ? (
                        <Badge variant="live">{isVietnamese ? "Đang diễn ra" : "Live"}</Badge>
                      ) : (
                        <Badge variant="outline">{item.duration || "60 phút"}</Badge>
                      )}
                    </div>

                    <h4 className="text-sm font-semibold text-ink leading-snug">
                      {item.title}
                    </h4>

                    <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-line text-xs text-ink-soft">
                      <span className="flex items-center gap-1">
                        <Users className="w-3.5 h-3.5" />
                        {item.participants.length} {isVietnamese ? "người" : "invited"}
                      </span>

                      <div className="flex items-center gap-3">
                        {item.status === "upcoming" && (
                          <button
                            type="button"
                            onClick={() => handleCancelScheduled(item.id, item.title)}
                            className="text-danger hover:underline cursor-pointer font-medium"
                          >
                            {isVietnamese ? "Hủy" : "Cancel"}
                          </button>
                        )}
                        {item.status === "in_progress" ? (
                          <button
                            type="button"
                            onClick={() => handleJoinLiveSchedule(item.roomId)}
                            className="font-semibold text-coral hover:underline cursor-pointer"
                          >
                            {isVietnamese ? "Vào phòng" : "Join live"}
                          </button>
                        ) : item.status === "upcoming" ? (
                          <span className="text-[11px] font-medium text-ink-soft">
                            {isVietnamese ? `Tự mở ${item.startTime}` : `Opens ${item.startTime}`}
                          </span>
                        ) : (
                          <Link href="/history" className="font-medium text-accent hover:underline">
                            {isVietnamese ? "Đã kết thúc" : "Ended"}
                          </Link>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      <Dialog open={scheduleDialogOpen} onOpenChange={setScheduleDialogOpen}>
        <DialogContent className="sm:max-w-[500px] p-6">
          <form onSubmit={handleCreateScheduledMeeting}>
            <DialogHeader>
              <DialogTitle className="text-lg font-semibold">
                {isVietnamese ? "Đặt lịch cuộc họp mới" : "Schedule a meeting"}
              </DialogTitle>
              <DialogDescription>
                {isVietnamese
                  ? "Tạo lịch hẹn từ hôm nay trở đi và gửi email mời tới thành viên."
                  : "Set up a future session from today onward and notify invitees."}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-ink block">
                  {isVietnamese ? "Tiêu đề cuộc họp" : "Meeting title"}
                </label>
                <Input
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    setFormError(null);
                  }}
                  placeholder={isVietnamese ? "Ví dụ: Rà soát thiết kế" : "e.g. Project Sync"}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-ink block">
                  {isVietnamese ? "Nội dung / Ghi chú" : "Description / Agenda"}
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={isVietnamese ? "Ghi chú nhanh chủ đề..." : "Outline topics..."}
                  rows={2}
                  className="w-full rounded-lg border border-line bg-paper p-3 text-xs text-ink focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-ink block">
                    {isVietnamese ? "Ngày" : "Date"}
                  </label>
                  <Input
                    type="date"
                    min={todayStr}
                    value={date}
                    onChange={(e) => {
                      setDate(e.target.value);
                      setFormError(null);
                    }}
                    required
                    className="text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-ink block">
                    {isVietnamese ? "Bắt đầu" : "Start"}
                  </label>
                  <Input
                    type="time"
                    value={startTime}
                    onChange={(e) => {
                      setStartTime(e.target.value);
                      setFormError(null);
                    }}
                    required
                    className="text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-ink block">
                    {isVietnamese ? "Kết thúc" : "End"}
                  </label>
                  <Input
                    type="time"
                    value={endTime}
                    onChange={(e) => {
                      setEndTime(e.target.value);
                      setFormError(null);
                    }}
                    required
                    className="text-xs"
                  />
                </div>
              </div>

              {formError && (
                <p
                  role="alert"
                  className="text-xs text-danger bg-danger/10 p-2.5 rounded-lg border border-danger/25"
                >
                  {formError}
                </p>
              )}

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-medium text-ink block">
                    {isVietnamese ? "Email người tham gia (cách nhau bởi dấu phẩy)" : "Invite emails"}
                  </label>
                  {friends.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setFriendPickerOpen((v) => !v)}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-accent hover:underline cursor-pointer"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>
                        {friendPickerOpen
                          ? isVietnamese
                            ? "Ẩn danh sách bạn bè"
                            : "Hide friends"
                          : isVietnamese
                          ? `Chọn từ Bạn bè (${friends.length})`
                          : `Pick from Friends (${friends.length})`}
                      </span>
                    </button>
                  )}
                </div>

                {friendPickerOpen && friends.length > 0 && (
                  <div className="max-h-36 overflow-y-auto rounded-xl border border-line bg-paper-deep/45 p-1.5 space-y-1">
                    {friends.map((rel) => {
                      const email = rel.user.email || "";
                      const selected = participantsInput
                        .toLowerCase()
                        .split(/[,;\s]+/)
                        .includes(email.toLowerCase());
                      return (
                        <button
                          key={rel.friendshipId || rel.user.id}
                          type="button"
                          onClick={() => toggleFriendEmailInSchedule(email)}
                          className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-left text-xs transition-colors cursor-pointer ${
                            selected
                              ? "bg-accent-soft text-accent font-semibold"
                              : "hover:bg-paper text-ink"
                          }`}
                        >
                          <div className="min-w-0">
                            <span className="block truncate">{rel.user.fullName}</span>
                            <span className="block text-[11px] text-ink-soft font-mono truncate">
                              {email}
                            </span>
                          </div>
                          {selected && <Check className="w-3.5 h-3.5 text-accent shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                )}

                <Input
                  value={participantsInput}
                  onChange={(e) => setParticipantsInput(e.target.value)}
                  placeholder="minh@example.com, lan@example.com"
                  className="text-xs"
                />
                <p className="text-[11px] text-ink-soft">
                  {isVietnamese
                    ? "Phòng họp sẽ tự động mở đúng giờ bắt đầu và tự đóng khi hết giờ kết thúc."
                    : "The room will open automatically at start time and close automatically at end time."}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-ink block">
                    {isVietnamese ? "Mật khẩu phòng (tùy chọn)" : "Passcode (optional)"}
                  </label>
                  <Input
                    type="text"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Ví dụ: 559-102"
                    className="text-xs font-mono"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-ink block">
                    {isVietnamese ? "Quyền truy cập" : "Visibility"}
                  </label>
                  <select
                    value={visibility}
                    onChange={(e) => setVisibility(e.target.value as "public" | "team" | "private")}
                    className="h-9 w-full rounded-lg border border-line bg-paper px-3 text-xs text-ink focus:outline-none focus:border-accent"
                  >
                    <option value="team">{isVietnamese ? "Thành viên nhóm" : "Group visible"}</option>
                    <option value="private">{isVietnamese ? "Riêng tư" : "Private"}</option>
                    <option value="public">{isVietnamese ? "Công khai qua liên kết" : "Open link"}</option>
                  </select>
                </div>
              </div>
            </div>

            <DialogFooter className="gap-2">
              <Button type="button" variant="outline" onClick={() => setScheduleDialogOpen(false)}>
                {t.cancel}
              </Button>
              <Button type="submit" variant="accent" disabled={isSubmitting}>
                {isSubmitting
                  ? isVietnamese
                    ? "Đang lưu..."
                    : "Saving..."
                  : isVietnamese
                  ? "Lưu lịch họp"
                  : "Save schedule"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
