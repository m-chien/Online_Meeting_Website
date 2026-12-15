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
              : "—",
            duration: m.meetingType === "INSTANT" ? "45 phút" : "60 phút",
            meetingLink: `/meeting/${m.meetingCode}`,
            host: {
              name: m.host?.fullName || "Chủ phòng",
              email: m.host?.email || "",
              avatar: m.host?.avatarUrl,
            },
            participants: [
              {
                id: "p1",
                name: m.host?.fullName || "Chủ phòng",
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
      m.host.name.toLowerCase().includes(search.toLowerCase()) ||
      m.roomId.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="px-4 md:px-8 py-6 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-paper-deep text-ink border border-line flex items-center justify-center shrink-0">
            <Film className="w-5 h-5" />
          </div>
          <div className="space-y-0.5">
            <h1 className="text-2xl font-extrabold text-ink tracking-tight">
              {t.historyTitle}
            </h1>
            <p className="text-sm text-ink-soft">{t.historySubtitle}</p>
          </div>
        </div>

        <div className="studio-card px-4 py-2.5 rounded-xl text-xs text-ink-soft self-start sm:self-center">
          <span>{t.totalCallsMonth} </span>
          <strong className="text-ink font-semibold tabular-nums">
            {completedMeetings.length} {isVietnamese ? "cuộc họp" : "sessions"}
          </strong>
        </div>
      </div>

      <div className="studio-card rounded-2xl p-3.5 flex items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-ink-soft absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.searchHistoryPlaceholder}
            className="pl-9 h-9"
          />
        </div>
      </div>

      <div className="studio-card rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-paper-deep/70 text-ink-soft border-b border-line font-medium">
              <tr>
                <th className="py-3 px-4">{t.thSessionTitle}</th>
                <th className="py-3 px-4">{t.thHost}</th>
                <th className="py-3 px-4">{t.thParticipants}</th>
                <th className="py-3 px-4">{t.thDateTime}</th>
                <th className="py-3 px-4">{t.thDuration}</th>
                <th className="py-3 px-4">{t.thRecording}</th>
                <th className="py-3 px-4 text-right">{t.thActions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line text-ink">
              {completedMeetings.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-sm text-ink-soft">
                    {isVietnamese ? "Chưa có lịch sử cuộc họp nào." : "No meeting history found."}
                  </td>
                </tr>
              ) : (
                completedMeetings.map((item) => (
                  <tr key={item.id} className="hover:bg-paper-deep/40 transition-colors">
                    <td className="py-3.5 px-4 max-w-xs">
                      <div className="text-sm font-medium text-ink truncate">{item.title}</div>
                      <div className="text-[11px] text-ink-soft font-mono mt-0.5">
                        {item.roomId}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2">
                        <Avatar className="w-6 h-6 border border-line">
                          {item.host.avatar ? <AvatarImage src={item.host.avatar} alt={item.host.name} /> : null}
                          <AvatarFallback className="text-[9px] bg-paper-deep text-ink">
                            {getInitials(item.host.name)}
                          </AvatarFallback>
                        </Avatar>
                        <span className="text-ink-soft">{item.host.name}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-1.5 text-ink-soft">
                        <Users className="w-3.5 h-3.5" />
                        <span>
                          {item.participants.length} {t.attendedCount}
                        </span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-ink-soft tabular-nums">
                      {item.startTime}
                    </td>
                    <td className="py-3.5 px-4 text-ink-soft">{item.duration || "45 phút"}</td>
                    <td className="py-3.5 px-4">
                      {item.recordingUrl ? (
                        <Link href="/recordings">
                          <Badge variant="success" className="cursor-pointer gap-1">
                            <Film className="w-3 h-3" />
                            {t.watchReplay}
                          </Badge>
                        </Link>
                      ) : (
                        <span className="text-xs text-ink-soft">{t.noRecording}</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right">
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
