"use client";

import * as React from "react";
import Link from "next/link";
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Plus,
  Users,
} from "lucide-react";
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
import { allMeetings } from "@/data/mock-data";
import { meetingApi, ApiMeeting } from "@/lib/api";
import { useLanguage } from "@/lib/i18n";

export default function SchedulePage() {
  const { t, isVietnamese } = useLanguage();
  const [viewMode, setViewMode] = React.useState<"month" | "week" | "day">("month");
  const [scheduleDialogOpen, setScheduleDialogOpen] = React.useState(false);

  // Form states
  const [title, setTitle] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [date, setDate] = React.useState("2026-11-05");
  const [startTime, setStartTime] = React.useState("10:00");
  const [endTime, setEndTime] = React.useState("11:00");
  const [participantsInput, setParticipantsInput] = React.useState("sarah@meetspace.io, jordan@meetspace.io");
  const [password, setPassword] = React.useState("");
  const [visibility, setVisibility] = React.useState<"public" | "team" | "private">("team");
  const [scheduledList, setScheduledList] = React.useState(allMeetings);

  // Fetch real meetings from MongoDB on load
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
              name: m.host?.fullName || "Alex Rivera",
              email: m.host?.email || "alex@meetspace.io",
            },
            startTime: m.startedAt
              ? new Date(m.startedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
              : m.scheduledStartAt
              ? new Date(m.scheduledStartAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
              : "10:00 AM",
            endTime: m.scheduledEndAt
              ? new Date(m.scheduledEndAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
              : "11:00 AM",
            duration: m.meetingType === "INSTANT" ? "Live" : "1 hr",
            status: (m.status === "LIVE" ? "in_progress" : m.status === "ENDED" ? "completed" : "upcoming") as "upcoming" | "in_progress" | "completed",
            meetingLink: `https://meetspace.io/meeting/${m.meetingCode}`,
            participants: [
              {
                id: "u1",
                name: m.host?.fullName || "Alex Rivera",
                email: m.host?.email || "alex@meetspace.io",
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
  }, []);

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
          name: created.host?.fullName || "Alex Rivera",
          email: created.host?.email || "alex@meetspace.io",
        },
        startTime: `${startTime}`,
        endTime: `${endTime}`,
        duration: "1 hr",
        status: "upcoming" as const,
        meetingLink: `https://meetspace.io/meeting/${created.meetingCode}`,
        participants: [
          {
            id: "u1",
            name: created.host?.fullName || "Alex Rivera",
            email: created.host?.email || "alex@meetspace.io",
            role: "Host" as const,
            isMuted: false,
            isCameraOff: false,
          },
        ],
      };

      setScheduledList((prev) => [newMeeting, ...prev]);
    } catch (err) {
      console.warn("Backend error, falling back locally:", err);
      const fallbackMeeting = {
        id: `scheduled-${Date.now()}`,
        roomId: `meet-${Math.floor(100 + Math.random() * 900)}`,
        title,
        description,
        host: {
          id: "user-current",
          name: "Alex Rivera",
          email: "alex@meetspace.io",
        },
        startTime: `${startTime}`,
        endTime: `${endTime}`,
        duration: "1 hr",
        status: "upcoming" as const,
        meetingLink: `https://meetspace.io/m/meet-${Math.floor(100 + Math.random() * 900)}`,
        participants: [
          {
            id: "u1",
            name: "Alex Rivera",
            email: "alex@meetspace.io",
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

  // Generate calendar days for November 2026
  const daysInMonth = Array.from({ length: 30 }, (_, i) => i + 1);

  return (
    <div className="px-4 md:px-8 py-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#263345] tracking-tight">
            {t.schedulePageTitle}
          </h1>
          <p className="text-xs sm:text-sm text-[#7B8795] mt-1">
            {t.schedulePageSubtitle}
          </p>
        </div>

        <Button
          onClick={() => setScheduleDialogOpen(true)}
          className="bg-[#293B52] text-white hover:bg-[#1E2D3E] flex items-center gap-1.5 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>{t.scheduleForLater}</span>
        </Button>
      </div>

      {/* Main Grid: Calendar on Left (8 cols) & Today's Schedule on Right (4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Calendar View */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-[#E5E9EE] p-5 shadow-2xs space-y-5">
          {/* Calendar Header Controls */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#E5E9EE]">
            <div className="flex items-center gap-3">
              <h2 className="text-base sm:text-lg font-bold text-[#263345]">
                November 2026
              </h2>
              <div className="flex items-center gap-1 bg-[#EDF1F5] p-0.5 rounded-lg">
                <button className="p-1 rounded text-[#7B8795] hover:text-[#263345] hover:bg-white transition-all">
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button className="p-1 rounded text-[#7B8795] hover:text-[#263345] hover:bg-white transition-all">
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Month / Week / Day Toggle */}
            <div className="flex p-1 bg-[#EDF1F5] rounded-xl self-start sm:self-auto">
              <button
                onClick={() => setViewMode("month")}
                className={`px-3 py-1 text-xs font-semibold rounded-lg transition-all ${
                  viewMode === "month"
                    ? "bg-white text-[#293B52] shadow-xs"
                    : "text-[#7B8795] hover:text-[#263345]"
                }`}
              >
                Month
              </button>
              <button
                onClick={() => setViewMode("week")}
                className={`px-3 py-1 text-xs font-semibold rounded-lg transition-all ${
                  viewMode === "week"
                    ? "bg-white text-[#293B52] shadow-xs"
                    : "text-[#7B8795] hover:text-[#263345]"
                }`}
              >
                Week
              </button>
              <button
                onClick={() => setViewMode("day")}
                className={`px-3 py-1 text-xs font-semibold rounded-lg transition-all ${
                  viewMode === "day"
                    ? "bg-white text-[#293B52] shadow-xs"
                    : "text-[#7B8795] hover:text-[#263345]"
                }`}
              >
                Day
              </button>
            </div>
          </div>

          {/* Month Day Headers */}
          <div className="grid grid-cols-7 gap-1 text-center text-xs font-semibold text-[#7B8795] pb-2">
            <div>Sun</div>
            <div>Mon</div>
            <div>Tue</div>
            <div>Wed</div>
            <div>Thu</div>
            <div>Fri</div>
            <div>Sat</div>
          </div>

          {/* Month Grid Cells */}
          <div className="grid grid-cols-7 gap-1.5">
            {daysInMonth.map((day) => {
              const isToday = day === 5;
              const hasMeeting = day === 5 || day === 9 || day === 12 || day === 18;

              return (
                <div
                  key={day}
                  className={`min-h-[72px] sm:min-h-[88px] p-2 rounded-xl border transition-all text-xs flex flex-col justify-between ${
                    isToday
                      ? "bg-[#E8EEF5]/50 border-[#293B52] shadow-2xs"
                      : "bg-[#F5F6F4]/50 border-transparent hover:border-[#E5E9EE] hover:bg-white"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`font-semibold ${
                        isToday
                          ? "w-6 h-6 rounded-full bg-[#293B52] text-white flex items-center justify-center text-xs"
                          : "text-[#263345]"
                      }`}
                    >
                      {day}
                    </span>
                    {hasMeeting && !isToday && (
                      <span className="w-1.5 h-1.5 rounded-full bg-[#D4A477]" />
                    )}
                  </div>

                  {isToday && (
                    <div className="mt-1 space-y-1">
                      <div className="px-1.5 py-0.5 rounded bg-[#293B52] text-white text-[10px] truncate font-medium">
                        10:00 Q4 Review
                      </div>
                      <div className="px-1.5 py-0.5 rounded bg-[#EDF1F5] text-[#293B52] text-[10px] truncate font-medium hidden sm:block">
                        11:45 Infra Sync
                      </div>
                    </div>
                  )}

                  {day === 12 && (
                    <div className="mt-1 px-1.5 py-0.5 rounded bg-[#EBF2EE] text-[#4A725D] text-[10px] truncate font-medium">
                      2:00 PM Demo
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Side: Today's Timeline Schedule */}
        <div className="lg:col-span-4 space-y-5">
          <div className="bg-white rounded-2xl border border-[#E5E9EE] p-5 shadow-2xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#E5E9EE]">
              <div>
                <h3 className="text-sm font-bold text-[#263345]">Today&apos;s Schedule</h3>
                <p className="text-xs text-[#7B8795]">Thursday, Nov 5, 2026</p>
              </div>
              <Badge variant="secondary" className="text-xs">
                3 Events
              </Badge>
            </div>

            <div className="space-y-3.5">
              {scheduledList.slice(0, 3).map((item, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-xl border border-[#E5E9EE] bg-[#F5F6F4]/40 hover:bg-[#E8EEF5]/40 transition-colors group"
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-bold text-[#293B52]">
                      {item.startTime}
                    </span>
                    {item.status === "in_progress" ? (
                      <Badge variant="live" className="text-[10px] py-0">
                        Live
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-[10px] py-0 text-[#7B8795]">
                        {item.duration || "45m"}
                      </Badge>
                    )}
                  </div>

                  <h4 className="text-xs font-bold text-[#263345] group-hover:text-[#293B52] transition-colors leading-snug">
                    {item.title}
                  </h4>

                  <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-[#E5E9EE] text-[11px] text-[#7B8795]">
                    <span className="flex items-center gap-1 font-mono">
                      <Users className="w-3 h-3" />
                      {item.participants.length} invited
                    </span>

                    <Link href={`/meeting/${item.roomId}`}>
                      <span className="font-semibold text-[#293B52] hover:underline">
                        Join Call →
                      </span>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Schedule Meeting Dialog */}
      <Dialog open={scheduleDialogOpen} onOpenChange={setScheduleDialogOpen}>
        <DialogContent className="sm:max-w-[520px] p-6 border-[#E5E9EE]">
          <form onSubmit={handleCreateScheduledMeeting}>
            <DialogHeader>
              <div className="flex items-center gap-2 mb-1">
                <span className="p-2 rounded-xl bg-[#E8EEF5] text-[#293B52]">
                  <CalendarIcon className="w-5 h-5" />
                </span>
                <DialogTitle className="text-xl">Schedule a Meeting</DialogTitle>
              </div>
              <DialogDescription>
                Set up a future session with automatic calendar invites and notifications.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4">
              <div>
                <label className="text-xs font-semibold text-[#263345] mb-1.5 block">
                  Meeting Title
                </label>
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Sprint 43 Planning & Backlog Grooming"
                  required
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-[#263345] mb-1.5 block">
                  Description / Agenda
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Outline topics and goals..."
                  rows={2}
                  className="w-full rounded-lg border border-[#E5E9EE] bg-white p-2.5 text-xs text-[#263345] focus:outline-none focus:border-[#293B52]"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-semibold text-[#263345] mb-1 block">
                    Date
                  </label>
                  <Input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="text-xs"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#263345] mb-1 block">
                    Start Time
                  </label>
                  <Input
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="text-xs"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#263345] mb-1 block">
                    End Time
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
                <label className="text-xs font-semibold text-[#263345] mb-1 block">
                  Invite Participants (comma separated)
                </label>
                <Input
                  value={participantsInput}
                  onChange={(e) => setParticipantsInput(e.target.value)}
                  placeholder="sarah.c@meetspace.io, marcus.b@..."
                  className="text-xs font-mono"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-[#263345] mb-1 block">
                    Passcode (Optional)
                  </label>
                  <Input
                    type="text"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="e.g. 559-102"
                    className="text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#263345] mb-1 block">
                    Visibility
                  </label>
                  <select
                    value={visibility}
                    onChange={(e) => setVisibility(e.target.value as "public" | "team" | "private")}
                    className="h-9 w-full rounded-lg border border-[#E5E9EE] bg-white px-2.5 text-xs text-[#263345] focus:outline-none focus:border-[#293B52]"
                  >
                    <option value="team">Team Visible</option>
                    <option value="private">Private (Invite Only)</option>
                    <option value="public">Open Link</option>
                  </select>
                </div>
              </div>
            </div>

            <DialogFooter className="gap-2 sm:gap-0">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setScheduleDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="bg-[#293B52] text-white hover:bg-[#1E2D3E]"
              >
                Save Schedule
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

