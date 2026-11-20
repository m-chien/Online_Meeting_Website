"use client";

import * as React from "react";
import Link from "next/link";
import { Users, Search, Film } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { getInitials } from "@/lib/utils";
import { useLanguage } from "@/lib/i18n";
import { meetingApi, ApiMeeting } from "@/lib/api";
import { Meeting } from "@/types";

export default function HistoryPage() {
  const [search, setSearch] = React.useState("");
  const { t, isVietnamese } = useLanguage();
  const [completedList, setCompletedList] = React.useState<Meeting[]>([]);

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
            status: (m.status === "LIVE" ? "in_progress" : m.status === "ENDED" ? "completed" : "upcoming") as
              | "upcoming"
              | "in_progress"
              | "completed",
            startTime: m.startedAt
              ? new Date(m.startedAt).toLocaleString("vi-VN", {
                  month: "2-digit",
                  day: "2-digit",
                  hour: "2-digit",
                  minute: "2-digit",
                })
              : m.scheduledStartAt
              ? new Date(m.scheduledStartAt).toLocaleString("vi-VN", {
                  month: "2-digit",
                  day: "2-digit",
                  hour: "2-digit",
                  minute: "2-digit",
                })
              : "19/11 · 10:00",
            duration: m.meetingType === "INSTANT" ? "45 phút" : "60 phút",
            meetingLink: `/meeting/${m.meetingCode}`,
            host: {
              name: m.host?.fullName || "Minh Anh",
              email: m.host?.email || "",
              avatar: m.host?.avatarUrl,
            },
            participants: [
              {
                id: "p1",
                name: m.host?.fullName || "Minh Anh",
                email: m.host?.email || "",
                role: "Host" as const,
                avatar: m.host?.avatarUrl,
                isMuted: false,
                isCameraOff: false,
              },
            ],
          }));
          setCompletedList(mapped);
        }
      })
      .catch(() => {});
  }, []);

  const completedMeetings = completedList.filter(
    (m) =>
      m.title.toLowerCase().includes(search.toLowerCase()) ||
      m.host.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="px-4 md:px-8 py-7 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-line">
        <div>
          <span className="font-mono text-[11px] uppercase tracking-widest text-ink-soft block mb-1.5">
            {isVietnamese ? "NHẬT KÝ CHUYẾN ĐI" : "CALL LOGS"}
          </span>
          <h1 className="font-editorial text-[clamp(2rem,4vw,3.25rem)] font-medium text-ink leading-[1.1] tracking-tight">
            {t.historyTitle}
          </h1>
          <p className="text-xs sm:text-sm text-ink-soft mt-1">{t.historySubtitle}</p>
        </div>

        <div className="bg-paper border border-ink shadow-hard-sm px-3.5 py-2 rounded-sm text-xs text-ink-soft self-start sm:self-end">
          <span>{t.totalCallsMonth} </span>
          <strong className="font-mono text-ink font-semibold">
            {completedMeetings.length} {isVietnamese ? "chuyến" : "sessions"}
          </strong>
        </div>
      </div>

      <div className="bg-paper border border-ink rounded-sm shadow-hard-sm p-3.5 flex items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-ink-soft absolute left-3 top-1/2 -translate-y-1/2" strokeWidth={1.5} />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.searchHistoryPlaceholder}
            className="pl-9 bg-paper-deep/45 text-xs h-9"
          />
        </div>
      </div>

      <div className="bg-paper border border-ink rounded-sm shadow-hard overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-paper-deep text-ink-soft border-b border-line font-mono text-[11px] uppercase tracking-wider">
              <tr>
                <th className="py-3.5 px-5">{t.thSessionTitle}</th>
                <th className="py-3.5 px-5">{t.thHost}</th>
                <th className="py-3.5 px-5">{t.thParticipants}</th>
                <th className="py-3.5 px-5">{t.thDateTime}</th>
                <th className="py-3.5 px-5">{t.thDuration}</th>
                <th className="py-3.5 px-5">{t.thRecording}</th>
                <th className="py-3.5 px-5 text-right">{t.thActions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line text-ink">
              {completedMeetings.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-xs text-ink-soft">
                    {isVietnamese ? "Chưa có lịch sử cuộc họp nào." : "No meeting history found."}
                  </td>
                </tr>
              ) : (
                completedMeetings.map((item) => (
                  <tr key={item.id} className="hover:bg-paper-deep/50 transition-colors">
                    <td className="py-4 px-5 max-w-xs">
                      <div className="font-editorial text-sm font-medium truncate">{item.title}</div>
                      <div className="text-[10px] text-accent font-mono uppercase tracking-wider mt-0.5">
                        {item.roomId}
                      </div>
                    </td>
                    <td className="py-4 px-5">
                      <div className="flex items-center gap-2">
                        <Avatar className="w-6 h-6 border border-ink/40">
                          {item.host.avatar ? <AvatarImage src={item.host.avatar} alt={item.host.name} /> : null}
                          <AvatarFallback className="text-[9px] font-mono bg-paper-deep text-ink">
                            {getInitials(item.host.name)}
                          </AvatarFallback>
                        </Avatar>
                        <span>{item.host.name}</span>
                      </div>
                    </td>
                    <td className="py-4 px-5">
                      <div className="flex items-center gap-1.5 text-ink-soft">
                        <Users className="w-3.5 h-3.5" strokeWidth={1.5} />
                        <span>
                          {item.participants.length} {t.attendedCount}
                        </span>
                      </div>
                    </td>
                    <td className="py-4 px-5 font-mono text-[11px] text-ink-soft">{item.startTime}</td>
                    <td className="py-4 px-5 font-mono font-medium">{item.duration || "45 phút"}</td>
                    <td className="py-4 px-5">
                      {item.recordingUrl ? (
                        <Link href="/recordings">
                          <Badge variant="success" className="cursor-pointer text-[10px]">
                            <Film className="w-3 h-3 mr-1" strokeWidth={1.5} />
                            {t.watchReplay}
                          </Badge>
                        </Link>
                      ) : (
                        <span className="text-[11px] text-ink-soft">{t.noRecording}</span>
                      )}
                    </td>
                    <td className="py-4 px-5 text-right">
                      <Link href={`/meeting/${item.roomId}`}>
                        <Button variant="outline" size="sm" className="h-8 text-xs">
                          {t.viewSummary}
                        </Button>
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
