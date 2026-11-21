"use client";

import * as React from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Plus, Users, XCircle, Calendar as CalendarIcon, Clock } from "lucide-react";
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
import { meetingApi, ApiMeeting } from "@/lib/api";
import { Meeting } from "@/types";
import { useLanguage } from "@/lib/i18n";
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
  const { t, isVietnamese } = useLanguage();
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
  const [password, setPassword] = React.useState("");
  const [visibility, setVisibility] = React.useState<"public" | "team" | "private">("team");
  const [formError, setFormError] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [scheduledList, setScheduledList] = React.useState<ScheduledEventItem[]>([]);

  const loadMeetings = React.useCallback(() => {
    meetingApi
      .getMeetings({ size: 80 })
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
  }, [loadMeetings]);

  const openScheduleModalForDate = (targetDateKey?: string) => {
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
            ? `Đã đặt lịch họp (${created.meetingCode}) và gửi ${invitedCount} email mời.`
            : `Meeting scheduled (${created.meetingCode}) with ${invitedCount} invitation(s).`
          : isVietnamese
          ? `Đã đặt lịch họp thành công (${created.meetingCode}).`
          : `Meeting scheduled (${created.meetingCode}).`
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
    <div className="px-4 md:px-8 py-7 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-line">
        <div>
          <span className="font-mono text-[11px] uppercase tracking-widest text-ink-soft block mb-1.5">
            {isVietnamese ? "LỊCH KHỞI HÀNH THÁNG" : "MONTHLY TIMETABLE"}
          </span>
          <h1 className="font-editorial text-[clamp(2rem,4vw,3.25rem)] font-medium text-ink leading-[1.1] tracking-tight">
            {t.schedulePageTitle}
          </h1>
          <p className="text-xs sm:text-sm text-ink-soft mt-1">{t.schedulePageSubtitle}</p>
        </div>

        <Button
          variant="accent"
          onClick={() => openScheduleModalForDate(selectedDate)}
          className="flex items-center gap-1.5 text-xs self-start sm:self-end"
        >
          <Plus className="w-4 h-4" strokeWidth={1.5} />
          <span>{t.scheduleForLater}</span>
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="bg-paper border border-ink rounded-sm shadow-hard lg:col-span-8 p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-line">
            <div className="flex items-center gap-3 flex-wrap">
              <h2 className="font-editorial text-xl font-medium text-ink">{monthHeading}</h2>
              <div className="bg-paper-deep border border-line flex items-center gap-1 p-0.5 rounded-sm">
                <button
                  type="button"
                  onClick={handlePrevPeriod}
                  aria-label="Tháng trước"
                  className="p-1.5 rounded-sm text-ink-soft hover:text-ink hover:bg-paper transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" strokeWidth={1.5} />
                </button>
                <button
                  type="button"
                  onClick={handleJumpToday}
                  className="px-2 py-1 font-mono text-[10px] uppercase tracking-wider text-ink-soft hover:text-ink hover:bg-paper rounded-sm transition-colors cursor-pointer"
                >
                  {isVietnamese ? "Hôm nay" : "Today"}
                </button>
                <button
                  type="button"
                  onClick={handleNextPeriod}
                  aria-label="Tháng sau"
                  className="p-1.5 rounded-sm text-ink-soft hover:text-ink hover:bg-paper transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" strokeWidth={1.5} />
                </button>
              </div>
            </div>

            <div className="bg-paper-deep border border-line flex p-1 rounded-sm self-start sm:self-auto">
              {[
                { id: "month" as const, label: isVietnamese ? "Tháng" : "Month" },
                { id: "week" as const, label: isVietnamese ? "Tuần" : "Week" },
                { id: "day" as const, label: isVietnamese ? "Ngày" : "Day" },
              ].map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => setViewMode(mode.id)}
                  className={`px-3 py-1 text-xs font-medium rounded-sm transition-colors cursor-pointer ${
                    viewMode === mode.id
                      ? "bg-accent text-accent-ink border border-ink"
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
              <div className="grid grid-cols-7 gap-1 text-center font-mono text-[11px] uppercase tracking-wider text-ink-soft pb-1">
                {weekDays.map((d) => (
                  <div key={d}>{d}</div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-2">
                {leadingEmptyDays.map((blank) => (
                  <div
                    key={`blank-${blank}`}
                    className="min-h-[76px] sm:min-h-[88px] rounded-sm bg-paper-deep/15 border border-line/40"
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
                      className={`min-h-[76px] sm:min-h-[88px] p-2 rounded-sm border transition-colors text-xs flex flex-col justify-between text-left cursor-pointer ${
                        isSelected
                          ? "bg-accent/10 border-accent shadow-hard-sm"
                          : isToday
                          ? "bg-paper border-ink"
                          : "bg-paper-deep/40 border-line hover:border-ink"
                      }`}
                    >
                      <div className="flex items-center justify-between w-full">
                        <span
                          className={`font-mono text-xs font-medium ${
                            isToday
                              ? "w-6 h-6 rounded-sm bg-accent text-accent-ink border border-ink flex items-center justify-center"
                              : "text-ink"
                          }`}
                        >
                          {day}
                        </span>
                        {dayEvents.length > 0 && !isToday && (
                          <span className="w-2 h-2 rounded-full bg-accent" />
                        )}
                      </div>

                      {dayEvents.length > 0 && (
                        <div className="mt-1 space-y-1 w-full">
                          {dayEvents.slice(0, 2).map((ev) => (
                            <div
                              key={ev.id}
                              className={`px-1.5 py-0.5 rounded-sm text-[10px] truncate font-mono ${
                                ev.status === "in_progress"
                                  ? "bg-accent text-accent-ink"
                                  : "bg-paper text-ink border border-line"
                              }`}
                            >
                              {ev.startTime} {ev.title}
                            </div>
                          ))}
                          {dayEvents.length > 2 && (
                            <div className="text-[10px] font-mono text-ink-soft pl-0.5">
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
                    className={`min-h-[210px] p-3 rounded-sm border space-y-2.5 cursor-pointer transition-colors ${
                      isSelected
                        ? "bg-accent/10 border-accent shadow-hard-sm"
                        : "bg-paper-deep/35 border-line hover:border-ink"
                    }`}
                  >
                    <div className="flex items-center justify-between pb-2 border-b border-line">
                      <span className="font-mono text-[10px] uppercase text-ink-soft">{wd.label}</span>
                      <span
                        className={`font-mono text-xs font-medium px-1.5 py-0.5 rounded-sm ${
                          isToday ? "bg-accent text-accent-ink border border-ink" : "text-ink"
                        }`}
                      >
                        {wd.dayNum}/{wd.monthNum}
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      {dayEvents.length === 0 ? (
                        <p className="text-[11px] text-ink-soft/70">—</p>
                      ) : (
                        dayEvents.map((ev) => (
                          <Link
                            key={ev.id}
                            href={`/meeting/${ev.roomId}`}
                            onClick={(e) => e.stopPropagation()}
                            className="block p-1.5 rounded-sm bg-paper border border-line hover:border-ink text-[10px] font-mono"
                          >
                            <div className="text-accent font-medium">{ev.startTime}</div>
                            <div className="truncate text-ink">{ev.title}</div>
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
              <div className="flex items-center justify-between pb-2 border-b border-line">
                <div className="flex items-center gap-2 font-mono text-xs text-ink">
                  <CalendarIcon className="w-4 h-4 text-accent" strokeWidth={1.5} />
                  <span>{formattedSelectedDate}</span>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => openScheduleModalForDate(selectedDate)}
                  className="text-xs h-8"
                >
                  + {isVietnamese ? "Thêm chuyến ngày này" : "Add on this date"}
                </Button>
              </div>

              {selectedDayEvents.length === 0 ? (
                <div className="py-12 text-center border border-dashed border-line rounded-sm bg-paper-deep/30 space-y-2">
                  <p className="text-xs text-ink-soft">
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
                      className="p-4 rounded-sm border border-line bg-paper-deep/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 font-mono text-xs">
                          <span className="text-accent font-medium">
                            {item.startTime} – {item.endTime}
                          </span>
                          <span className="text-ink-soft">· {item.roomId.toUpperCase()}</span>
                          <Badge variant={item.status === "in_progress" ? "live" : "outline"} className="text-[10px]">
                            {item.status === "in_progress" ? "Live" : item.duration}
                          </Badge>
                        </div>
                        <h4 className="font-editorial text-base font-medium text-ink">{item.title}</h4>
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
                            className="h-8 text-xs text-danger border-danger/40"
                          >
                            <XCircle className="w-3.5 h-3.5 mr-1" strokeWidth={1.5} />
                            {isVietnamese ? "Hủy lịch" : "Cancel"}
                          </Button>
                        )}
                        <Link href={`/meeting/${item.roomId}`}>
                          <Button type="button" size="sm" variant="accent" className="h-8 text-xs">
                            {isVietnamese ? "Lên tàu →" : "Board →"}
                          </Button>
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="lg:col-span-4 space-y-5">
          <div className="bg-paper border border-ink rounded-sm shadow-hard p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-line">
              <div>
                <h3 className="font-editorial text-lg font-medium text-ink">
                  {selectedDate === todayStr
                    ? isVietnamese
                      ? "Lịch hôm nay"
                      : "Today's Schedule"
                    : isVietnamese
                    ? "Lịch ngày chọn"
                    : "Selected Day"}
                </h3>
                <p className="font-mono text-[11px] text-ink-soft">{formattedSelectedDate}</p>
              </div>
              <Badge variant="accent" className="text-[10px]">
                {selectedDayEvents.length} {isVietnamese ? "Chuyến" : "Events"}
              </Badge>
            </div>

            <div className="space-y-3">
              {selectedDayEvents.length === 0 ? (
                <div className="py-6 text-center space-y-2">
                  <p className="text-xs text-ink-soft">
                    {isVietnamese ? "Không có lịch hẹn trong ngày này." : "No scheduled trips on this day."}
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
                    className="p-4 rounded-sm border border-line bg-paper-deep/45 hover:border-ink transition-colors group"
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="font-mono text-xs font-medium text-accent flex items-center gap-1">
                        <Clock className="w-3 h-3" strokeWidth={1.5} />
                        {item.startTime} – {item.endTime}
                      </span>
                      {item.status === "in_progress" ? (
                        <Badge variant="live" className="text-[10px]">
                          Live
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="text-[10px]">
                          {item.duration || "60m"}
                        </Badge>
                      )}
                    </div>

                    <h4 className="font-editorial text-base font-medium text-ink group-hover:text-accent transition-colors leading-snug">
                      {item.title}
                    </h4>

                    <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-line font-mono text-[11px] text-ink-soft">
                      <span className="flex items-center gap-1">
                        <Users className="w-3 h-3" strokeWidth={1.5} />
                        {item.participants.length} {isVietnamese ? "người" : "invited"}
                      </span>

                      <div className="flex items-center gap-2.5">
                        {item.status === "upcoming" && (
                          <button
                            type="button"
                            onClick={() => handleCancelScheduled(item.id, item.title)}
                            className="text-danger hover:underline cursor-pointer"
                          >
                            {isVietnamese ? "Hủy" : "Cancel"}
                          </button>
                        )}
                        <Link href={`/meeting/${item.roomId}`}>
                          <span className="font-medium text-accent hover:underline">
                            {isVietnamese ? "Lên tàu →" : "Board →"}
                          </span>
                        </Link>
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
        <DialogContent className="sm:max-w-[520px] p-6">
          <form onSubmit={handleCreateScheduledMeeting}>
            <DialogHeader>
              <DialogTitle className="font-editorial text-2xl font-medium">
                {isVietnamese ? "Đặt lịch chuyến họp mới" : "Schedule a Meeting"}
              </DialogTitle>
              <DialogDescription>
                {isVietnamese
                  ? "Tạo lịch hẹn từ hôm nay trở đi và gửi email mời tới thành viên."
                  : "Set up a future session from today onward and notify invitees."}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4">
              <div>
                <label className="font-mono text-[11px] uppercase tracking-wider text-ink-soft mb-1.5 block">
                  {isVietnamese ? "Tiêu đề cuộc họp" : "Meeting Title"}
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

              <div>
                <label className="font-mono text-[11px] uppercase tracking-wider text-ink-soft mb-1.5 block">
                  {isVietnamese ? "Nội dung / Ghi chú" : "Description / Agenda"}
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={isVietnamese ? "Ghi chú nhanh chủ đề..." : "Outline topics..."}
                  rows={2}
                  className="w-full rounded-sm border border-line bg-paper p-3 text-xs text-ink focus:outline-none focus:border-ink"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="font-mono text-[10px] uppercase tracking-wider text-ink-soft mb-1 block">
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
                <div>
                  <label className="font-mono text-[10px] uppercase tracking-wider text-ink-soft mb-1 block">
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
                <div>
                  <label className="font-mono text-[10px] uppercase tracking-wider text-ink-soft mb-1 block">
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
                  className="text-xs text-danger bg-danger/10 p-2.5 rounded-sm border border-danger/40"
                >
                  {formError}
                </p>
              )}

              <div>
                <label className="font-mono text-[10px] uppercase tracking-wider text-ink-soft mb-1 block">
                  {isVietnamese ? "Email người tham gia (cách nhau bởi dấu phẩy)" : "Invite Emails"}
                </label>
                <Input
                  value={participantsInput}
                  onChange={(e) => setParticipantsInput(e.target.value)}
                  placeholder="minh@example.com, lan@example.com"
                  className="text-xs font-mono"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-mono text-[10px] uppercase tracking-wider text-ink-soft mb-1 block">
                    {isVietnamese ? "Mật khẩu phòng (Tùy chọn)" : "Passcode (Optional)"}
                  </label>
                  <Input
                    type="text"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Ví dụ: 559-102"
                    className="text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="font-mono text-[10px] uppercase tracking-wider text-ink-soft mb-1 block">
                    {isVietnamese ? "Quyền truy cập" : "Visibility"}
                  </label>
                  <select
                    value={visibility}
                    onChange={(e) => setVisibility(e.target.value as "public" | "team" | "private")}
                    className="h-10 w-full rounded-sm border border-line bg-paper px-3 text-xs text-ink focus:outline-none focus:border-ink"
                  >
                    <option value="team">{isVietnamese ? "Thành viên nhóm" : "Group Visible"}</option>
                    <option value="private">{isVietnamese ? "Riêng tư" : "Private"}</option>
                    <option value="public">{isVietnamese ? "Công khai qua liên kết" : "Open Link"}</option>
                  </select>
                </div>
              </div>
            </div>

            <DialogFooter className="gap-2 sm:gap-2">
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
                  : "Save Schedule"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
