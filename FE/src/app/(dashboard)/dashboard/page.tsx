"use client";

import * as React from "react";
import Link from "next/link";
import {
  Calendar as CalendarIcon,
  Wifi,
  ArrowUpRight,
  Video,
  LogIn,
  Film,
} from "lucide-react";
import { MagneticButton } from "@/components/ui/magnetic-button";
import { FeaturedMeetingCard } from "@/components/dashboard/featured-meeting-card";
import { ParticipantStrip } from "@/components/dashboard/participant-strip";
import { MeetingInsights } from "@/components/dashboard/meeting-insights";
import { DashboardChatRoom } from "@/components/dashboard/dashboard-chat-room";
import { PromoCard } from "@/components/dashboard/promo-card";
import { CreateMeetingDialog } from "@/components/shared/create-meeting-dialog";
import { JoinMeetingDialog } from "@/components/shared/join-meeting-dialog";
import { meetingApi, participantApi, authApi, ApiMeeting, ApiParticipant } from "@/lib/api";
import { Meeting, Participant } from "@/types";
import { useLanguage } from "@/lib/i18n";

export default function DashboardPage() {
  const [featuredMeeting, setFeaturedMeeting] = React.useState<Meeting | null>(null);
  const [userName, setUserName] = React.useState("Bạn");
  const [createOpen, setCreateOpen] = React.useState(false);
  const [joinOpen, setJoinOpen] = React.useState(false);
  const { t, isVietnamese } = useLanguage();
  const currentDate = isVietnamese ? "Thứ Năm, 19 tháng 11, 2026" : "Thursday, November 19, 2026";

  React.useEffect(() => {
    authApi
      .getMe()
      .then((u) => {
        if (u?.fullName) setUserName(u.fullName);
      })
      .catch(() => {});

    meetingApi
      .getMeetings({ size: 5 })
      .then(async (res) => {
        const list = res?.content || [];
        if (list.length === 0) {
          setFeaturedMeeting(null);
          return;
        }
        const target: ApiMeeting = list.find((m) => m.status === "LIVE") || list[0];
        let realParticipants: Participant[] = [];
        try {
          const apiParts = await participantApi.getParticipants(target.id);
          realParticipants = (apiParts || [])
            .filter((p: ApiParticipant) => p.status === "JOINED")
            .map((p: ApiParticipant) => ({
              id: p.id,
              name: p.displayName,
              email: p.email || "",
              role: p.role === "HOST" ? "Host" : p.role === "CO_HOST" ? "Co-host" : "Participant",
              isMuted: false,
              isCameraOff: false,
            }));
        } catch {}

        setFeaturedMeeting({
          id: target.id,
          roomId: target.meetingCode,
          title: target.title,
          description: target.description || "",
          host: {
            id: target.host?.id,
            name: target.host?.fullName || "Chủ phòng",
            email: target.host?.email || "",
            avatar: target.host?.avatarUrl,
          },
          startTime: target.startedAt
            ? new Date(target.startedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
            : "",
          status: target.status === "LIVE" ? "in_progress" : target.status === "ENDED" ? "completed" : "upcoming",
          participants: realParticipants,
        });
      })
      .catch(() => setFeaturedMeeting(null));
  }, []);

  const handleSelectParticipant = (p: Participant) => {
    setFeaturedMeeting((prev) => {
      if (!prev) return null;
      return {
        ...prev,
        participants: prev.participants.map((item) => ({
          ...item,
          isSpeaking: item.id === p.id,
        })),
      };
    });
  };

  return (
    <div className="px-4 md:px-8 py-7 max-w-7xl mx-auto space-y-7">
      {/* Top Greeting Hero — Matches Editorial Station Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-line">
        <div className="space-y-2">
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="font-mono text-[11px] uppercase tracking-widest text-ink-soft">
              {isVietnamese ? "NHÀ GA HỌP · BẢNG ĐIỀU KHIỂN" : "MEETING STATION · OVERVIEW"}
            </span>
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-sm font-mono text-[11px] uppercase tracking-wider bg-paper-deep text-ink border border-line">
              <span className="w-2 h-2 rounded-full bg-moss" />
              {t.statusOnline}
            </span>
          </div>
          <h1 className="font-editorial text-[clamp(2.25rem,4.8vw,4rem)] font-medium text-ink leading-[1.08] tracking-[-0.025em]">
            {t.greeting}, <em className="italic text-accent font-normal">{userName}</em>
          </h1>
          <p className="text-sm text-ink-soft">
            {t.dashboardSubtitle}
          </p>
        </div>

        {/* Date & Status */}
        <div className="flex items-center gap-2.5 self-start sm:self-end">
          <div className="bg-paper border border-ink shadow-hard-sm flex items-center gap-2 px-3 py-1.5 rounded-sm text-xs text-ink">
            <CalendarIcon className="w-3.5 h-3.5 text-accent" strokeWidth={1.5} />
            <span className="font-mono text-[11px] uppercase tracking-wider">{currentDate}</span>
          </div>

          <div className="bg-paper border border-line hidden lg:flex items-center gap-1.5 px-3 py-1.5 rounded-sm font-mono text-[11px] uppercase tracking-wider text-ink-soft">
            <Wifi className="w-3.5 h-3.5 text-moss" strokeWidth={1.5} />
            <span>WebRTC</span>
          </div>
        </div>
      </div>

      {/* Asymmetric Editorial Action Strip — Unified Paper & Ink Palette */}
      <div className="bg-paper border border-ink rounded-sm shadow-hard p-2 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-line">
        <div className="p-3.5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-wider text-accent">
              01 · {isVietnamese ? "MỞ CHUYẾN NGAY" : "INSTANT"}
            </span>
            <Video className="w-4 h-4 text-accent" strokeWidth={1.5} />
          </div>
          <div>
            <div className="font-editorial text-lg font-medium text-ink">
              {isVietnamese ? "Cuộc họp mới" : "New Meeting"}
            </div>
            <p className="text-[11px] text-ink-soft mt-0.5 mb-3">
              {isVietnamese ? "Mở phòng gọi video tức thì" : "Start an instant video call"}
            </p>
            <MagneticButton>
              <button
                type="button"
                onClick={() => setCreateOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-accent text-accent-ink border border-ink text-xs font-medium shadow-hard-sm hard-press-sm cursor-pointer"
              >
                <span>{isVietnamese ? "Mở phòng ngay" : "Launch Room"}</span>
                <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.5} />
              </button>
            </MagneticButton>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setJoinOpen(true)}
          className="p-3.5 text-left hover:bg-paper-deep/55 transition-colors flex flex-col justify-between gap-3 cursor-pointer group"
        >
          <div className="flex items-center justify-between w-full">
            <span className="font-mono text-[10px] uppercase tracking-wider text-ink-soft">
              02 · {isVietnamese ? "LÊN TÀU" : "BOARD"}
            </span>
            <LogIn className="w-4 h-4 text-ink-soft group-hover:text-accent transition-colors" strokeWidth={1.5} />
          </div>
          <div>
            <div className="font-editorial text-lg font-medium text-ink group-hover:text-accent transition-colors">
              {isVietnamese ? "Tham gia phòng" : "Join Meeting"}
            </div>
            <p className="text-[11px] text-ink-soft mt-0.5">
              {isVietnamese ? "Nhập mã phòng hoặc link mời" : "Enter room code or invite link"}
            </p>
          </div>
        </button>

        <Link
          href="/schedule"
          className="p-3.5 text-left hover:bg-paper-deep/55 transition-colors flex flex-col justify-between gap-3 group"
        >
          <div className="flex items-center justify-between w-full">
            <span className="font-mono text-[10px] uppercase tracking-wider text-ink-soft">
              03 · {isVietnamese ? "BẢNG GIỜ" : "SCHEDULE"}
            </span>
            <CalendarIcon className="w-4 h-4 text-ink-soft group-hover:text-accent transition-colors" strokeWidth={1.5} />
          </div>
          <div>
            <div className="font-editorial text-lg font-medium text-ink group-hover:text-accent transition-colors">
              {isVietnamese ? "Lên lịch họp" : "Schedule"}
            </div>
            <p className="text-[11px] text-ink-soft mt-0.5">
              {isVietnamese ? "Đặt hẹn & gửi lời mời trước" : "Plan sessions & send invites"}
            </p>
          </div>
        </Link>

        <Link
          href="/recordings"
          className="p-3.5 text-left hover:bg-paper-deep/55 transition-colors flex flex-col justify-between gap-3 group"
        >
          <div className="flex items-center justify-between w-full">
            <span className="font-mono text-[10px] uppercase tracking-wider text-ink-soft">
              04 · {isVietnamese ? "LƯU TRỮ" : "ARCHIVE"}
            </span>
            <Film className="w-4 h-4 text-ink-soft group-hover:text-accent transition-colors" strokeWidth={1.5} />
          </div>
          <div>
            <div className="font-editorial text-lg font-medium text-ink group-hover:text-accent transition-colors">
              {isVietnamese ? "Bản ghi hình" : "Recordings"}
            </div>
            <p className="text-[11px] text-ink-soft mt-0.5">
              {isVietnamese ? "Xem lại video đã lưu trữ" : "Watch saved call recordings"}
            </p>
          </div>
        </Link>
      </div>

      {/* 2-Column Responsive Dashboard Body */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-6">
          <FeaturedMeetingCard
            meeting={featuredMeeting}
            onCreateMeeting={() => setCreateOpen(true)}
          />

          <ParticipantStrip
            participants={featuredMeeting?.participants || []}
            onSelectParticipant={handleSelectParticipant}
          />

          <MeetingInsights />
        </div>

        <div className="lg:col-span-4 space-y-6">
          <DashboardChatRoom meetingId={featuredMeeting?.id} />
          <PromoCard />
        </div>
      </div>

      <CreateMeetingDialog open={createOpen} onOpenChange={setCreateOpen} />
      <JoinMeetingDialog open={joinOpen} onOpenChange={setJoinOpen} />
    </div>
  );
}
