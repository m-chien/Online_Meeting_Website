"use client";

import * as React from "react";
import Link from "next/link";
import {
  Users,
  Search,
  Film,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { allMeetings } from "@/data/mock-data";
import { getInitials } from "@/lib/utils";
import { useLanguage } from "@/lib/i18n";
import { meetingApi, ApiMeeting } from "@/lib/api";

export default function HistoryPage() {
  const [search, setSearch] = React.useState("");
  const { t, isVietnamese } = useLanguage();
  const [completedList, setCompletedList] = React.useState(allMeetings);

  // Fetch real meetings from MongoDB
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
            status: (m.status === "LIVE" ? "in_progress" : m.status === "ENDED" ? "completed" : "upcoming") as "upcoming" | "in_progress" | "completed",
            startTime: m.startedAt
              ? new Date(m.startedAt).toLocaleDateString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })
              : m.scheduledStartAt
              ? new Date(m.scheduledStartAt).toLocaleDateString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })
              : "Nov 5, 10:00 AM",
            duration: m.meetingType === "INSTANT" ? "45 mins" : "1 hr",
            meetingLink: `/meeting/${m.meetingCode}`,
            host: {
              name: m.host?.fullName || "Alex Rivera",
              email: m.host?.email || "alex@meetspace.io",
              avatar: m.host?.avatarUrl || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
            },
            participants: [
              {
                id: "p1",
                name: m.host?.fullName || "Alex Rivera",
                email: m.host?.email || "alex@meetspace.io",
                role: "Host" as const,
                avatar: m.host?.avatarUrl || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
                isMuted: false,
                isCameraOff: false,
              },
            ],
            recordingUrl: m.status === "ENDED" ? "https://meetspace.io/recordings/sample" : undefined,
          }));
          setCompletedList(mapped);
        }
      })
      .catch(() => {});
  }, []);

  const completedMeetings = completedList.filter(
    (m) =>
      (m.title.toLowerCase().includes(search.toLowerCase()) ||
        m.host.name.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="px-4 md:px-8 py-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#263345] tracking-tight">
            {t.historyTitle}
          </h1>
          <p className="text-xs sm:text-sm text-[#7B8795] mt-1">
            {t.historySubtitle}
          </p>
        </div>

        {/* Stats Pill */}
        <div className="flex items-center gap-3">
          <div className="px-3 py-1.5 rounded-xl bg-white border border-[#E5E9EE] text-xs text-[#7B8795] shadow-2xs">
            <span>{t.totalCallsMonth} </span>
            <strong className="text-[#263345]">
              {completedMeetings.length} {isVietnamese ? "Phiên họp" : "Sessions"}
            </strong>
          </div>
        </div>
      </div>

      {/* Search Bar */}
      <div className="bg-white rounded-2xl p-4 border border-[#E5E9EE] flex items-center justify-between gap-4 shadow-2xs">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#7B8795] absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.searchHistoryPlaceholder}
            className="pl-9 bg-[#F5F6F4] border-transparent focus:border-[#293B52] focus:bg-white text-xs h-9"
          />
        </div>
      </div>

      {/* History Table */}
      <div className="bg-white rounded-2xl border border-[#E5E9EE] overflow-hidden shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F5F6F4] text-[#7B8795] border-b border-[#E5E9EE] font-semibold uppercase tracking-wider">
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
            <tbody className="divide-y divide-[#E5E9EE] text-[#263345]">
              {completedMeetings.map((item) => (
                <tr key={item.id} className="hover:bg-[#F5F6F4]/50 transition-colors">
                  <td className="py-4 px-4 font-semibold max-w-xs">
                    <div className="truncate">{item.title}</div>
                    <div className="text-[10px] text-[#7B8795] font-mono mt-0.5">{item.roomId}</div>
                  </td>
                  <td className="py-4 px-4">
                    <div className="flex items-center gap-2">
                      <Avatar className="w-6 h-6">
                        <AvatarImage src={item.host.avatar} />
                        <AvatarFallback className="text-[9px]">
                          {getInitials(item.host.name)}
                        </AvatarFallback>
                      </Avatar>
                      <span>{item.host.name}</span>
                    </div>
                  </td>
                  <td className="py-4 px-4">
                    <div className="flex items-center gap-1.5 text-[#7B8795]">
                      <Users className="w-3.5 h-3.5 text-[#293B52]" />
                      <span>{item.participants.length} {t.attendedCount}</span>
                    </div>
                  </td>
                  <td className="py-4 px-4 text-[#7B8795]">
                    {item.startTime}
                  </td>
                  <td className="py-4 px-4 font-mono font-medium">
                    {item.duration || "45 mins"}
                  </td>
                  <td className="py-4 px-4">
                    {item.recordingUrl ? (
                      <Link href="/recordings">
                        <Badge variant="success" className="cursor-pointer text-[10px] py-0.5">
                          <Film className="w-3 h-3 mr-1" />
                          {t.watchReplay}
                        </Badge>
                      </Link>
                    ) : (
                      <span className="text-[11px] text-[#7B8795]">{t.noRecording}</span>
                    )}
                  </td>
                  <td className="py-4 px-4 text-right">
                    <Link href={`/meeting/${item.roomId}`}>
                      <Button variant="outline" size="sm" className="h-7 text-xs border-[#E5E9EE]">
                        {t.viewSummary}
                      </Button>
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
