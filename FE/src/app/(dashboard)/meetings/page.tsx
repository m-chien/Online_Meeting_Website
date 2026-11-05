"use client";

import * as React from "react";
import Link from "next/link";
import {
  Video,
  Plus,
  Search,
  Clock,
  Users,
  Copy,
  Check,
  ArrowRight,
  LayoutGrid,
  List,
  Database,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { allMeetings as initialMockMeetings } from "@/data/mock-data";
import { CreateMeetingDialog } from "@/components/shared/create-meeting-dialog";
import { getInitials } from "@/lib/utils";
import { meetingApi, ApiMeeting } from "@/lib/api";
import { Meeting } from "@/types";
import { useLanguage } from "@/lib/i18n";

export default function MeetingsPage() {
  const { t, isVietnamese } = useLanguage();
  const [search, setSearch] = React.useState("");
  const [tab, setTab] = React.useState<"all" | "upcoming" | "in_progress" | "completed">("all");
  const [viewMode, setViewMode] = React.useState<"cards" | "table">("cards");
  const [createOpen, setCreateOpen] = React.useState(false);
  const [copiedId, setCopiedId] = React.useState<string | null>(null);

  const [meetings, setMeetings] = React.useState<Meeting[]>(initialMockMeetings);
  const [isDbConnected, setIsDbConnected] = React.useState(false);
  const [isLoading, setIsLoading] = React.useState(false);

  // Load meetings from MongoDB Backend
  const loadMeetings = React.useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await meetingApi.getMeetings({ size: 50 });
      if (res && res.content && res.content.length > 0) {
        // Map backend MongoDB meetings to frontend Meeting type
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
            description: m.description || "Video conference session hosted via MeetSpace & MongoDB.",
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
        setIsDbConnected(true);
      }
    } catch (err) {
      console.warn("Could not load from MongoDB backend, using fallback meetings:", err);
      setIsDbConnected(false);
    } finally {
      setIsLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadMeetings();
  }, [loadMeetings]);

  const filteredMeetings = meetings.filter((m) => {
    const matchesSearch =
      m.title.toLowerCase().includes(search.toLowerCase()) ||
      m.roomId.toLowerCase().includes(search.toLowerCase()) ||
      m.host.name.toLowerCase().includes(search.toLowerCase());

    if (!matchesSearch) return false;
    if (tab === "all") return true;
    return m.status === tab;
  });

  const handleCopy = (roomId: string) => {
    const link = typeof window !== "undefined"
      ? `${window.location.origin}/meeting/${roomId}`
      : `https://meetspace.io/meeting/${roomId}`;
    navigator.clipboard.writeText(link);
    setCopiedId(roomId);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="px-4 md:px-8 py-6 max-w-7xl mx-auto space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold text-[#263345] tracking-tight">
              {t.meetingsTitle}
            </h1>
            {isDbConnected ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#EBF2EE] text-[#739B85] border border-[#D1E3D8]">
                <Database className="w-3 h-3 text-[#739B85]" />
                <span>{t.dbConnectedBadge} ({meetings.length})</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#EDF1F5] text-[#7B8795]">
                <Database className="w-3 h-3" />
                <span>Local Data</span>
              </span>
            )}
          </div>
          <p className="text-xs sm:text-sm text-[#7B8795] mt-1">
            {t.meetingsSubtitle}
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <Button
            variant="outline"
            size="sm"
            onClick={loadMeetings}
            disabled={isLoading}
            className="flex items-center gap-1.5 text-xs text-[#293B52] border-[#E5E9EE]"
            title="Refresh from MongoDB"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
            <span className="hidden sm:inline">{t.refresh}</span>
          </Button>

          <Button
            onClick={() => setCreateOpen(true)}
            className="bg-[#293B52] text-white hover:bg-[#1E2D3E] flex items-center gap-1.5 text-xs font-semibold shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>{t.newMeeting}</span>
          </Button>
        </div>
      </div>

      {/* Control Bar: Search + Tabs + Grid/Table Toggle */}
      <div className="bg-white rounded-2xl p-4 border border-[#E5E9EE] flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 shadow-2xs">
        {/* Search */}
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#7B8795] absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.searchMeetingPlaceholder}
            className="pl-9 bg-[#F5F6F4] border-transparent focus:border-[#293B52] focus:bg-white text-xs h-9"
          />
        </div>

        {/* Status Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 md:pb-0">
          <div className="flex p-1 bg-[#EDF1F5] rounded-xl shrink-0">
            <button
              onClick={() => setTab("all")}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                tab === "all"
                  ? "bg-white text-[#263345] shadow-xs"
                  : "text-[#7B8795] hover:text-[#263345]"
              }`}
            >
              {t.allFilter} ({meetings.length})
            </button>
            <button
              onClick={() => setTab("upcoming")}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                tab === "upcoming"
                  ? "bg-white text-[#263345] shadow-xs"
                  : "text-[#7B8795] hover:text-[#263345]"
              }`}
            >
              {t.upcomingFilter}
            </button>
            <button
              onClick={() => setTab("in_progress")}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                tab === "in_progress"
                  ? "bg-white text-[#263345] shadow-xs"
                  : "text-[#7B8795] hover:text-[#263345]"
              }`}
            >
              {t.liveFilter}
            </button>
            <button
              onClick={() => setTab("completed")}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                tab === "completed"
                  ? "bg-white text-[#263345] shadow-xs"
                  : "text-[#7B8795] hover:text-[#263345]"
              }`}
            >
              {t.completedFilter}
            </button>
          </div>

          {/* View Mode Toggle */}
          <div className="hidden sm:flex p-1 bg-[#EDF1F5] rounded-xl shrink-0">
            <button
              onClick={() => setViewMode("cards")}
              className={`p-1.5 rounded-lg transition-all ${
                viewMode === "cards" ? "bg-white text-[#293B52] shadow-xs" : "text-[#7B8795]"
              }`}
              title="Cards View"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode("table")}
              className={`p-1.5 rounded-lg transition-all ${
                viewMode === "table" ? "bg-white text-[#293B52] shadow-xs" : "text-[#7B8795]"
              }`}
              title="Table View"
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Empty State */}
      {filteredMeetings.length === 0 && (
        <div className="bg-white rounded-2xl border border-[#E5E9EE] p-12 text-center">
          <div className="w-12 h-12 rounded-full bg-[#E8EEF5] text-[#293B52] flex items-center justify-center mx-auto mb-3">
            <Video className="w-6 h-6" />
          </div>
          <h3 className="text-base font-semibold text-[#263345]">No meetings found</h3>
          <p className="text-xs text-[#7B8795] mt-1 max-w-sm mx-auto">
            Try adjusting your search criteria or create a new session to connect with teammates.
          </p>
          <Button
            onClick={() => setCreateOpen(true)}
            className="mt-4 bg-[#293B52] text-white text-xs"
          >
            Create New Meeting
          </Button>
        </div>
      )}

      {/* Cards View */}
      {viewMode === "cards" && filteredMeetings.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredMeetings.map((m) => {
            const isLive = m.status === "in_progress";
            const isUpcoming = m.status === "upcoming";

            return (
              <div
                key={m.id}
                className="bg-white rounded-2xl border border-[#E5E9EE] p-5 flex flex-col justify-between hover:border-[#D3DFED] transition-all hover:shadow-xs group"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="font-mono text-xs text-[#293B52] font-semibold bg-[#E8EEF5] px-2.5 py-0.5 rounded-md">
                      {m.roomId}
                    </span>

                    {isLive && (
                      <Badge variant="live" className="text-xs">
                        In Progress
                      </Badge>
                    )}
                    {isUpcoming && (
                      <Badge variant="secondary" className="text-xs">
                        Upcoming
                      </Badge>
                    )}
                    {!isLive && !isUpcoming && (
                      <Badge variant="outline" className="text-xs text-[#7B8795]">
                        Completed
                      </Badge>
                    )}
                  </div>

                  <h3 className="text-sm sm:text-base font-bold text-[#263345] group-hover:text-[#293B52] transition-colors leading-snug line-clamp-2">
                    {m.title}
                  </h3>

                  {m.description && (
                    <p className="text-xs text-[#7B8795] mt-1.5 line-clamp-2 leading-relaxed">
                      {m.description}
                    </p>
                  )}

                  <div className="space-y-1.5 mt-4 pt-4 border-t border-[#E5E9EE] text-xs text-[#7B8795]">
                    <div className="flex items-center gap-2">
                      <Clock className="w-3.5 h-3.5 text-[#293B52]" />
                      <span>{m.startTime} {m.duration ? `• ${m.duration}` : ""}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <Users className="w-3.5 h-3.5 text-[#293B52]" />
                      <span>{m.participants.length} invited members</span>
                    </div>
                  </div>
                </div>

                {/* Host Info & Card Footer Action */}
                <div className="mt-5 pt-4 border-t border-[#E5E9EE] flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Avatar className="w-7 h-7">
                      <AvatarImage src={m.host.avatar} />
                      <AvatarFallback className="text-[10px] bg-[#E8EEF5]">
                        {getInitials(m.host.name)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="text-[11px]">
                      <div className="font-semibold text-[#263345] leading-none">{m.host.name}</div>
                      <div className="text-[#7B8795] text-[10px]">Host</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => handleCopy(m.roomId)}
                      title="Copy invitation link"
                      className="p-1.5 rounded-lg border border-[#E5E9EE] hover:bg-[#F5F6F4] text-[#7B8795] hover:text-[#263345] transition-colors"
                    >
                      {copiedId === m.roomId ? (
                        <Check className="w-3.5 h-3.5 text-[#739B85]" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>

                    <Link href={`/meeting/${m.roomId}`}>
                      <Button
                        size="sm"
                        className={`text-xs h-8 px-3 font-semibold ${
                          isLive
                            ? "bg-[#293B52] text-white hover:bg-[#1E2D3E]"
                            : "bg-[#EDF1F5] text-[#263345] hover:bg-[#E0E7EE]"
                        }`}
                      >
                        <span>{isLive ? "Join" : "Enter"}</span>
                        <ArrowRight className="w-3.5 h-3.5 ml-1" />
                      </Button>
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Table View */}
      {viewMode === "table" && filteredMeetings.length > 0 && (
        <div className="bg-white rounded-2xl border border-[#E5E9EE] overflow-hidden shadow-2xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F5F6F4] text-[#7B8795] border-b border-[#E5E9EE] font-semibold uppercase tracking-wider">
                <tr>
                  <th className="py-3 px-4">Meeting</th>
                  <th className="py-3 px-4">Room ID</th>
                  <th className="py-3 px-4">Host</th>
                  <th className="py-3 px-4">Date & Time</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E9EE] text-[#263345]">
                {filteredMeetings.map((m) => (
                  <tr key={m.id} className="hover:bg-[#F5F6F4]/50 transition-colors">
                    <td className="py-3.5 px-4 font-semibold max-w-xs truncate">
                      {m.title}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-medium text-[#293B52]">{m.roomId}</td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2">
                        <Avatar className="w-6 h-6">
                          <AvatarImage src={m.host.avatar} />
                          <AvatarFallback className="text-[9px]">
                            {getInitials(m.host.name)}
                          </AvatarFallback>
                        </Avatar>
                        <span>{m.host.name}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-[#7B8795]">{m.startTime}</td>
                    <td className="py-3.5 px-4">
                      {m.status === "in_progress" && (
                        <Badge variant="live">Live</Badge>
                      )}
                      {m.status === "upcoming" && (
                        <Badge variant="secondary">Upcoming</Badge>
                      )}
                      {m.status === "completed" && (
                        <Badge variant="outline">Done</Badge>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleCopy(m.roomId)}
                          className="p-1 rounded-md text-[#7B8795] hover:text-[#263345]"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <Link href={`/meeting/${m.roomId}`}>
                          <Button size="sm" variant="navySoft" className="h-7 text-xs">
                            Join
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

      <CreateMeetingDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        onSuccess={loadMeetings}
      />
    </div>
  );
}
