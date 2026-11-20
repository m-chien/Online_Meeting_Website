"use client";

import * as React from "react";
import Link from "next/link";
import {
  Clock,
  Users,
  ArrowUpRight,
  ChevronRight,
  Video,
  Calendar,
  Film,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { getInitials } from "@/lib/utils";
import { meetingApi, ApiMeeting } from "@/lib/api";
import { Meeting } from "@/types";
import { useLanguage } from "@/lib/i18n";

export function MeetingInsights() {
  const [filter, setFilter] = React.useState<"all" | "upcoming" | "completed">("all");
  const [meetings, setMeetings] = React.useState<Meeting[]>([]);
  const { t, isVietnamese } = useLanguage();

  React.useEffect(() => {
    meetingApi
      .getMeetings({ size: 10 })
      .then((res) => {
        if (res?.content && res.content.length > 0) {
          const mapped: Meeting[] = res.content.map((m: ApiMeeting) => {
            let status: "upcoming" | "in_progress" | "completed" = "upcoming";
            if (m.status === "LIVE") status = "in_progress";
            else if (m.status === "ENDED" || m.status === "CANCELLED") status = "completed";

            const startTimeStr = m.startedAt
              ? new Date(m.startedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
              : m.scheduledStartAt
              ? new Date(m.scheduledStartAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
              : "—";

            return {
              id: m.id,
              roomId: m.meetingCode,
              title: m.title,
              description: m.description || "",
              status,
              startTime: startTimeStr,
              duration: m.meetingType === "INSTANT" ? "Live" : "45 min",
              meetingLink: `/meeting/${m.meetingCode}`,
              host: {
                name: m.host?.fullName || "Chủ phòng",
                email: m.host?.email || "",
                avatar: m.host?.avatarUrl,
              },
              participants: [
                {
                  id: m.host?.id || "host",
                  name: m.host?.fullName || "Chủ phòng",
                  email: m.host?.email || "",
                  role: "Host",
                  avatar: m.host?.avatarUrl,
                  isMuted: false,
                  isCameraOff: false,
                },
              ],
              type: m.meetingType === "INSTANT" ? "daily" : "review",
            };
          });
          setMeetings(mapped);
        } else {
          setMeetings([]);
        }
      })
      .catch(() => setMeetings([]));
  }, []);

  const displayMeetings = React.useMemo(() => {
    if (filter === "upcoming") {
      return meetings.filter((m) => m.status === "upcoming" || m.status === "in_progress");
    }
    if (filter === "completed") {
      return meetings.filter((m) => m.status === "completed");
    }
    return meetings;
  }, [filter, meetings]);

  return (
    <div className="bg-paper border border-ink rounded-sm shadow-hard w-full p-5 sm:p-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-line">
        <div>
          <h3 className="font-editorial text-xl font-medium text-ink">
            {t.meetingOverview}
          </h3>
          <p className="text-xs text-ink-soft mt-0.5">
            {isVietnamese
              ? "Danh sách các buổi họp và phiên thảo luận gần đây"
              : "Overview of recent meetings and collaborative calls"}
          </p>
        </div>

        {/* Filter Tabs */}
        <div className="flex items-center gap-2">
          <div className="bg-paper-deep border border-line flex p-1 rounded-sm">
            {[
              { id: "all" as const, label: t.allFilter },
              { id: "upcoming" as const, label: t.upcomingFilter },
              { id: "completed" as const, label: t.completedFilter },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setFilter(item.id)}
                className={`px-3 py-1 text-xs font-medium rounded-sm transition-colors cursor-pointer ${
                  filter === item.id
                    ? "bg-accent text-accent-ink border border-ink"
                    : "text-ink-soft hover:text-ink"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <Link href="/meetings">
            <Button variant="ghost" size="sm" className="text-xs text-accent font-medium gap-1">
              <span>{isVietnamese ? "Xem tất cả" : "View All"}</span>
              <ChevronRight className="w-3.5 h-3.5" strokeWidth={1.5} />
            </Button>
          </Link>
        </div>
      </div>

      {/* Meeting Cards List */}
      <div className="divide-y divide-line mt-2">
        {displayMeetings.map((item) => {
          const isLive = item.status === "in_progress";
          const isUpcoming = item.status === "upcoming";

          return (
            <div
              key={item.id}
              className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 group hover:bg-paper-deep/50 rounded-sm px-2.5 -mx-2 transition-colors"
            >
              <div className="flex items-start sm:items-center gap-3.5">
                <div
                  className={`w-10 h-10 rounded-sm flex items-center justify-center shrink-0 border ${
                    isLive
                      ? "bg-accent/15 text-accent border-accent"
                      : isUpcoming
                      ? "bg-paper-deep text-ink border-ink/40"
                      : "bg-paper-deep/60 text-ink-soft border-line"
                  }`}
                >
                  {isLive ? (
                    <Video className="w-4 h-4" strokeWidth={1.5} />
                  ) : isUpcoming ? (
                    <Calendar className="w-4 h-4" strokeWidth={1.5} />
                  ) : (
                    <Film className="w-4 h-4" strokeWidth={1.5} />
                  )}
                </div>

                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="font-editorial text-base font-medium text-ink group-hover:text-accent transition-colors">
                      {item.title}
                    </h4>

                    {isLive && (
                      <Badge variant="live" className="text-[10px]">
                        {isVietnamese ? "Đang đi" : "In Transit"}
                      </Badge>
                    )}
                    {isUpcoming && (
                      <Badge variant="accent" className="text-[10px]">
                        {isVietnamese ? "Sắp khởi hành" : "Upcoming"}
                      </Badge>
                    )}
                    {!isLive && !isUpcoming && (
                      <Badge variant="secondary" className="text-[10px]">
                        {isVietnamese ? "Đã đến" : "Completed"}
                      </Badge>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1 font-mono text-[11px] text-ink-soft">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" strokeWidth={1.5} />
                      {item.startTime} {item.duration ? `(${item.duration})` : ""}
                    </span>

                    <span>Host: {item.host.name}</span>

                    <div className="flex items-center gap-1">
                      <Users className="w-3.5 h-3.5" strokeWidth={1.5} />
                      <span>
                        {item.participants.length} {isVietnamese ? "thành viên" : "members"}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pt-2 sm:pt-0 border-t sm:border-0 border-line">
                <div className="flex -space-x-2 overflow-hidden">
                  {item.participants.slice(0, 3).map((p, idx) => (
                    <Avatar key={idx} className="w-7 h-7 border border-ink bg-paper">
                      {p.avatar ? <AvatarImage src={p.avatar} alt={p.name} /> : null}
                      <AvatarFallback className="text-[9px] font-mono bg-paper-deep text-ink font-medium">
                        {getInitials(p.name)}
                      </AvatarFallback>
                    </Avatar>
                  ))}
                  {item.participants.length > 3 && (
                    <span className="flex items-center justify-center w-7 h-7 rounded-full bg-paper-deep font-mono text-[10px] font-medium text-ink border border-ink">
                      +{item.participants.length - 3}
                    </span>
                  )}
                </div>

                {isLive ? (
                  <Link href={`/meeting/${item.roomId}`}>
                    <Button size="sm" variant="accent" className="text-xs h-8 px-3.5">
                      <span>{isVietnamese ? "Lên tàu" : "Board"}</span>
                      <ArrowUpRight className="w-3.5 h-3.5 ml-1" strokeWidth={1.5} />
                    </Button>
                  </Link>
                ) : (
                  <Link href={`/meeting/${item.roomId}`}>
                    <Button variant="outline" size="sm" className="text-xs h-8 px-3.5">
                      {isVietnamese ? "Chi tiết" : "Details"}
                    </Button>
                  </Link>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
