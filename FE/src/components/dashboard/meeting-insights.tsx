"use client";

import * as React from "react";
import Link from "next/link";
import {
  Clock,
  Users,
  ArrowUpRight,
  Video,
  ChevronRight,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { allMeetings as defaultMockMeetings } from "@/data/mock-data";
import { getInitials } from "@/lib/utils";
import { meetingApi, ApiMeeting } from "@/lib/api";
import { Meeting } from "@/types";
import { useLanguage } from "@/lib/i18n";

export function MeetingInsights() {
  const [filter, setFilter] = React.useState<"all" | "upcoming" | "completed">("all");
  const [meetings, setMeetings] = React.useState<Meeting[]>(defaultMockMeetings);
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
              : "10:00 AM";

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
                name: m.host?.fullName || "Alex Rivera",
                email: m.host?.email || "alex@meetspace.io",
                avatar: m.host?.avatarUrl || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
              },
              participants: [
                {
                  id: "p1",
                  name: m.host?.fullName || "Alex Rivera",
                  email: m.host?.email || "alex@meetspace.io",
                  role: "Host",
                  avatar: m.host?.avatarUrl || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
                  isMuted: false,
                  isCameraOff: false,
                },
              ],
              type: m.meetingType === "INSTANT" ? "daily" : "review",
            };
          });
          setMeetings(mapped);
        }
      })
      .catch(() => {});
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
    <div className="w-full bg-white rounded-2xl border border-[#E5E9EE] p-5 shadow-2xs">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E5E9EE]">
        <div>
          <h3 className="text-sm font-bold text-[#263345] tracking-tight">
            {t.meetingOverview}
          </h3>
          <p className="text-xs text-[#7B8795]">
            {isVietnamese ? "Tổng quan các phiên thảo luận và lịch họp trong cơ sở dữ liệu MongoDB" : "Overview of collaborative sessions and team calls in MongoDB"}
          </p>
        </div>

        {/* Filter Tabs */}
        <div className="flex items-center gap-1.5">
          <div className="flex p-0.5 bg-[#EDF1F5] rounded-lg">
            <button
              onClick={() => setFilter("all")}
              className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-all ${
                filter === "all"
                  ? "bg-white text-[#263345] shadow-xs"
                  : "text-[#7B8795] hover:text-[#263345]"
              }`}
            >
              {t.allFilter}
            </button>
            <button
              onClick={() => setFilter("upcoming")}
              className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-all ${
                filter === "upcoming"
                  ? "bg-white text-[#263345] shadow-xs"
                  : "text-[#7B8795] hover:text-[#263345]"
              }`}
            >
              {t.upcomingFilter}
            </button>
            <button
              onClick={() => setFilter("completed")}
              className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-all ${
                filter === "completed"
                  ? "bg-white text-[#263345] shadow-xs"
                  : "text-[#7B8795] hover:text-[#263345]"
              }`}
            >
              {t.completedFilter}
            </button>
          </div>

          <Link href="/meetings">
            <Button variant="ghost" size="sm" className="text-xs text-[#293B52] font-semibold gap-1">
              <span>{isVietnamese ? "Xem tất cả" : "View All"}</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Button>
          </Link>
        </div>
      </div>

      {/* Meeting Cards List */}
      <div className="divide-y divide-[#E5E9EE] mt-1">
        {displayMeetings.map((item) => {
          const isLive = item.status === "in_progress";
          const isUpcoming = item.status === "upcoming";

          return (
            <div
              key={item.id}
              className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 group hover:bg-[#F5F6F4]/50 rounded-xl px-2 transition-colors"
            >
              {/* Meeting Info */}
              <div className="flex items-start sm:items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#E8EEF5] text-[#293B52] flex items-center justify-center shrink-0 mt-0.5 sm:mt-0">
                  <Video className="w-5 h-5" />
                </div>

                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="text-xs sm:text-sm font-semibold text-[#263345] group-hover:text-[#293B52] transition-colors">
                      {item.title}
                    </h4>

                    {isLive && (
                      <Badge variant="live" className="text-[10px] py-0 px-2">
                        In Progress
                      </Badge>
                    )}
                    {isUpcoming && (
                      <Badge variant="secondary" className="text-[10px] py-0 px-2">
                        Upcoming
                      </Badge>
                    )}
                    {!isLive && !isUpcoming && (
                      <Badge variant="outline" className="text-[10px] py-0 px-2 text-[#7B8795]">
                        Completed
                      </Badge>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1 text-xs text-[#7B8795]">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {item.startTime} {item.duration ? `(${item.duration})` : ""}
                    </span>

                    <span className="flex items-center gap-1 font-mono text-[11px]">
                      Host: {item.host.name}
                    </span>

                    <div className="flex items-center gap-1">
                      <Users className="w-3.5 h-3.5" />
                      <span>{item.participants.length} members</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Buttons & Avatars */}
              <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pt-2 sm:pt-0 border-t sm:border-0 border-[#E5E9EE]">
                {/* Participant Avatars Preview */}
                <div className="flex -space-x-1.5 overflow-hidden">
                  {item.participants.slice(0, 3).map((p, idx) => (
                    <Avatar key={idx} className="w-6 h-6 border-2 border-white">
                      <AvatarImage src={p.avatar} />
                      <AvatarFallback className="text-[9px] bg-[#E8EEF5]">
                        {getInitials(p.name)}
                      </AvatarFallback>
                    </Avatar>
                  ))}
                  {item.participants.length > 3 && (
                    <span className="flex items-center justify-center w-6 h-6 rounded-full bg-[#EDF1F5] text-[10px] font-semibold text-[#7B8795] border-2 border-white">
                      +{item.participants.length - 3}
                    </span>
                  )}
                </div>

                {isLive ? (
                  <Link href={`/meeting/${item.roomId}`}>
                    <Button size="sm" className="bg-[#293B52] hover:bg-[#1E2D3E] text-white text-xs font-semibold h-8 px-3.5">
                      <span>Join Call</span>
                      <ArrowUpRight className="w-3.5 h-3.5 ml-1" />
                    </Button>
                  </Link>
                ) : (
                  <Link href={`/meeting/${item.roomId}`}>
                    <Button variant="outline" size="sm" className="text-xs h-8 px-3 border-[#E5E9EE]">
                      Details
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

