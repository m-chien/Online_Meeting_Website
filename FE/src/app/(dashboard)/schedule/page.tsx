"use client";

import * as React from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Plus, Users } from "lucide-react";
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

export default function SchedulePage() {
  const { t, isVietnamese } = useLanguage();
  const [viewMode, setViewMode] = React.useState<"month" | "week" | "day">("month");
  const [scheduleDialogOpen, setScheduleDialogOpen] = React.useState(false);

  const [title, setTitle] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [date, setDate] = React.useState("2026-11-19");
  const [startTime, setStartTime] = React.useState("10:00");
  const [endTime, setEndTime] = React.useState("11:00");
  const [participantsInput, setParticipantsInput] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [visibility, setVisibility] = React.useState<"public" | "team" | "private">("team");
  const [scheduledList, setScheduledList] = React.useState<Meeting[]>([]);

  React.useEffect(() => {
    meetingApi
      .getMeetings({ size: 50 })
      .then((res) => {
        if (res?.content && res.content.length > 0) {
          const mapped = res.content.map((m: ApiMeeting) => ({
            id: m.id,
            roomId: m.meetingCode,
            title: m.title,
            description: m.description || "",
            host: {
              id: m.host?.id || "user-current",
              name: m.host?.fullName || "Minh Anh",
              email: m.host?.email || "",
            },
            startTime: m.startedAt
              ? new Date(m.startedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
              : m.scheduledStartAt
              ? new Date(m.scheduledStartAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
              : "10:00",
            endTime: m.scheduledEndAt
              ? new Date(m.scheduledEndAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
              : "11:00",
            duration: m.meetingType === "INSTANT" ? (isVietnamese ? "Trực tiếp" : "Live") : "60 phút",
            status: (m.status === "LIVE" ? "in_progress" : m.status === "ENDED" ? "completed" : "upcoming") as
              | "upcoming"
              | "in_progress"
              | "completed",
            meetingLink: `/meeting/${m.meetingCode}`,
            participants: [
              {
                id: "u1",
                name: m.host?.fullName || "Minh Anh",
                email: m.host?.email || "",
                role: "Host" as const,
                isMuted: false,
                isCameraOff: false,
              },
            ],
          }));
          setScheduledList(mapped);
        }
      })
      .catch(() => {});
  }, [isVietnamese]);

  const handleCreateScheduledMeeting = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title) return;

    try {
      const startIso = new Date(`${date}T${startTime}:00`).toISOString();
      const endIso = new Date(`${date}T${endTime}:00`).toISOString();

      const created = await meetingApi.createScheduledMeeting({
        title: title.trim(),
        description: description.trim() || undefined,
        scheduledStartAt: startIso,
        scheduledEndAt: endIso,
        meetingPassword: password || undefined,
        waitingRoomEnabled: true,
        allowGuest: true,
        allowChat: true,
        allowScreenShare: true,
      });

      const newMeeting = {
        id: created.id,
        roomId: created.meetingCode,
        title: created.title,
        description: created.description,
        host: {
          id: created.host?.id || "user-current",
          name: created.host?.fullName || "Bạn",
          email: created.host?.email || "",
        },
        startTime,
        endTime,
        duration: "60 phút",
        status: "upcoming" as const,
        meetingLink: `/meeting/${created.meetingCode}`,
        participants: [
          {
            id: "u1",
            name: created.host?.fullName || "Bạn",
            email: created.host?.email || "",
            role: "Host" as const,
            isMuted: false,
            isCameraOff: false,
          },
        ],
      };

      setScheduledList((prev) => [newMeeting, ...prev]);
    } catch {
      const code = `msp-${Math.floor(100 + Math.random() * 900)}`;
      const fallbackMeeting = {
        id: `scheduled-${Date.now()}`,
        roomId: code,
        title,
        description,
        host: { id: "user-current", name: "Bạn", email: "" },
        startTime,
        endTime,
        duration: "60 phút",
        status: "upcoming" as const,
        meetingLink: `/meeting/${code}`,
        participants: [
          {
            id: "u1",
            name: "Bạn",
            email: "",
            role: "Host" as const,
            isMuted: false,
            isCameraOff: false,
          },
        ],
      };
      setScheduledList((prev) => [fallbackMeeting, ...prev]);
    } finally {
      setScheduleDialogOpen(false);
      setTitle("");
      setDescription("");
    }
  };

  const daysInMonth = Array.from({ length: 30 }, (_, i) => i + 1);
  const weekDays = isVietnamese
    ? ["CN", "T2", "T3", "T4", "T5", "T6", "T7"]
    : ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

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
          onClick={() => setScheduleDialogOpen(true)}
          className="flex items-center gap-1.5 text-xs self-start sm:self-end"
        >
          <Plus className="w-4 h-4" strokeWidth={1.5} />
          <span>{t.scheduleForLater}</span>
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="bg-paper border border-ink rounded-sm shadow-hard lg:col-span-8 p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-line">
            <div className="flex items-center gap-3">
              <h2 className="font-editorial text-xl font-medium text-ink">
                {isVietnamese ? "Tháng 11, 2026" : "November 2026"}
              </h2>
              <div className="bg-paper-deep border border-line flex items-center gap-1 p-0.5 rounded-sm">
                <button
                  type="button"
                  aria-label="Tháng trước"
                  className="p-1.5 rounded-sm text-ink-soft hover:text-ink hover:bg-paper transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" strokeWidth={1.5} />
                </button>
                <button
                  type="button"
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

          <div className="grid grid-cols-7 gap-1 text-center font-mono text-[11px] uppercase tracking-wider text-ink-soft pb-1">
            {weekDays.map((d) => (
              <div key={d}>{d}</div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-2">
            {daysInMonth.map((day) => {
              const isToday = day === 19;
              const hasMeeting = day === 19 || day === 9 || day === 12 || day === 24;

              return (
                <div
                  key={day}
                  className={`min-h-[76px] sm:min-h-[88px] p-2 rounded-sm border transition-colors text-xs flex flex-col justify-between ${
                    isToday
                      ? "bg-accent/10 border-accent shadow-hard-sm"
                      : "bg-paper-deep/40 border-line hover:border-ink"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`font-mono text-xs font-medium ${
                        isToday
                          ? "w-6 h-6 rounded-sm bg-accent text-accent-ink border border-ink flex items-center justify-center"
                          : "text-ink"
                      }`}
                    >
                      {day}
                    </span>
                    {hasMeeting && !isToday && <span className="w-2 h-2 rounded-full bg-accent" />}
                  </div>

                  {isToday && (
                    <div className="mt-1 space-y-1">
                      <div className="px-1.5 py-0.5 rounded-sm bg-accent text-accent-ink text-[10px] truncate font-mono">
                        10:00 {isVietnamese ? "Họp nhóm" : "Sync"}
                      </div>
                      <div className="px-1.5 py-0.5 rounded-sm bg-paper text-ink border border-line text-[10px] truncate font-mono hidden sm:block">
                        14:30 {isVietnamese ? "Rà soát" : "Review"}
                      </div>
                    </div>
                  )}

                  {day === 12 && (
                    <div className="mt-1 px-1.5 py-0.5 rounded-sm bg-paper-deep text-ink border border-line text-[10px] truncate font-mono">
                      14:00 Demo
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-4 space-y-5">
          <div className="bg-paper border border-ink rounded-sm shadow-hard p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-line">
              <div>
                <h3 className="font-editorial text-lg font-medium text-ink">
                  {isVietnamese ? "Lịch hôm nay" : "Today's Schedule"}
                </h3>
                <p className="font-mono text-[11px] text-ink-soft">19/11/2026</p>
              </div>
              <Badge variant="accent" className="text-[10px]">
                {scheduledList.slice(0, 3).length} {isVietnamese ? "Chuyến" : "Events"}
              </Badge>
            </div>

            <div className="space-y-3">
              {scheduledList.length === 0 ? (
                <p className="text-xs text-ink-soft py-4 text-center">
                  {isVietnamese ? "Chưa có lịch hẹn nào." : "No scheduled trips yet."}
                </p>
              ) : (
                scheduledList.slice(0, 3).map((item, idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded-sm border border-line bg-paper-deep/45 hover:border-ink transition-colors group"
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="font-mono text-xs font-medium text-accent">
                        {item.startTime}
                      </span>
                      {item.status === "in_progress" ? (
                        <Badge variant="live" className="text-[10px]">
                          Live
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="text-[10px]">
                          {item.duration || "45m"}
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

                      <Link href={`/meeting/${item.roomId}`}>
                        <span className="font-medium text-accent hover:underline">
                          {isVietnamese ? "Lên tàu →" : "Board →"}
                        </span>
                      </Link>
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
                  ? "Tạo lịch hẹn trước và chia sẻ mã phòng tới các thành viên."
                  : "Set up a future session and share the room code with participants."}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4">
              <div>
                <label className="font-mono text-[11px] uppercase tracking-wider text-ink-soft mb-1.5 block">
                  {isVietnamese ? "Tiêu đề cuộc họp" : "Meeting Title"}
                </label>
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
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
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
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
                    onChange={(e) => setStartTime(e.target.value)}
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
                    onChange={(e) => setEndTime(e.target.value)}
                    className="text-xs"
                  />
                </div>
              </div>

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
              <Button type="submit" variant="accent">
                {isVietnamese ? "Lưu lịch họp" : "Save Schedule"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
