"use client";

import * as React from "react";
import Link from "next/link";
import {
  Calendar as CalendarIcon,
  Video,
  LogIn,
  Film,
  Plus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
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
import { useActiveMeeting } from "@/lib/active-meeting";

export default function DashboardPage() {
  const [featuredMeeting, setFeaturedMeeting] = React.useState<Meeting | null>(null);
  const [userName, setUserName] = React.useState("Bạn");
  const [createOpen, setCreateOpen] = React.useState(false);
  const [joinOpen, setJoinOpen] = React.useState(false);
  const { t, isVietnamese } = useLanguage();
  const { isBlockedFromAction, notifyBlocked } = useActiveMeeting();

  const handleOpenCreate = () => {
    if (isBlockedFromAction()) {
      notifyBlocked(isVietnamese);
      return;
    }
    setCreateOpen(true);
  };

  const handleOpenJoin = () => {
    if (isBlockedFromAction()) {
      notifyBlocked(isVietnamese);
      return;
    }
    setJoinOpen(true);
  };

  const currentDate = React.useMemo(() => {
    try {
      return new Intl.DateTimeFormat(isVietnamese ? "vi-VN" : "en-US", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      }).format(new Date());
    } catch {
      return "";
    }
  }, [isVietnamese]);

  React.useEffect(() => {
    authApi
      .getMe()
      .then((u) => {
        if (u?.fullName) setUserName(u.fullName);
      })
      .catch(() => {});

    meetingApi
      .getMeetings({ size: 5, scope: "mine24h" })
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
    <div className="px-4 md:px-8 py-6 max-w-7xl mx-auto space-y-6">
      {/* Ceramic Welcome Deck */}
      <section className="relative rounded-2xl studio-stage text-ink overflow-hidden px-6 py-6 sm:px-7">
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 px-3 py-0.5 rounded-full bg-accent-soft border border-accent/25 text-[11px] font-semibold text-accent">
              <span className="w-1.5 h-1.5 rounded-full bg-moss tally-ready" />
              <span className="capitalize">{currentDate || t.statusOnline}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-ink">
              {t.greeting}, {userName}
            </h1>
            <p className="text-sm text-ink-soft">{t.dashboardSubtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              variant="outline"
              size="default"
              onClick={handleOpenJoin}
              className="gap-1.5"
            >
              <LogIn className="w-4 h-4 text-accent" />
              <span>{isVietnamese ? "Tham gia bằng mã" : "Join with code"}</span>
            </Button>
            <Button
              variant="accent"
              size="default"
              onClick={handleOpenCreate}
              className="gap-1.5 px-5"
            >
              <Plus className="w-4 h-4" strokeWidth={2.25} />
              <span>{isVietnamese ? "Cuộc họp mới" : "New meeting"}</span>
            </Button>
          </div>
        </div>
      </section>

      {/* Quick Action Deck (Cohesive 2-Pigment Ceramic Tiles, zero rainbow top stripes) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={handleOpenCreate}
          className="studio-card studio-card-hover rounded-2xl p-4 text-left cursor-pointer flex items-start gap-3.5"
        >
          <div className="w-11 h-11 rounded-xl bg-accent-soft text-accent flex items-center justify-center shrink-0">
            <Video className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm font-bold text-ink">
              {isVietnamese ? "Tạo cuộc họp mới" : "New meeting"}
            </p>
            <p className="text-xs text-ink-soft mt-0.5">
              {isVietnamese ? "Mở phòng gọi video tức thì" : "Start an instant call"}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={handleOpenJoin}
          className="studio-card studio-card-hover rounded-2xl p-4 text-left cursor-pointer flex items-start gap-3.5"
        >
          <div className="w-11 h-11 rounded-xl bg-paper-deep text-ink flex items-center justify-center shrink-0">
            <LogIn className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm font-bold text-ink">
              {isVietnamese ? "Tham gia phòng" : "Join meeting"}
            </p>
            <p className="text-xs text-ink-soft mt-0.5">
              {isVietnamese ? "Nhập mã hoặc dán liên kết" : "Enter code or invite link"}
            </p>
          </div>
        </button>

        <Link
          href="/schedule"
          className="studio-card studio-card-hover rounded-2xl p-4 text-left flex items-start gap-3.5"
        >
          <div className="w-11 h-11 rounded-xl bg-paper-deep text-ink flex items-center justify-center shrink-0">
            <CalendarIcon className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm font-bold text-ink">
              {isVietnamese ? "Lên lịch họp" : "Schedule"}
            </p>
            <p className="text-xs text-ink-soft mt-0.5">
              {isVietnamese ? "Đặt lịch và gửi lời mời email" : "Plan sessions & send invites"}
            </p>
          </div>
        </Link>

        <Link
          href="/recordings"
          className="studio-card studio-card-hover rounded-2xl p-4 text-left flex items-start gap-3.5"
        >
          <div className="w-11 h-11 rounded-xl bg-coral-soft text-[#A34B42] dark:text-[#E59990] flex items-center justify-center shrink-0">
            <Film className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm font-bold text-ink">
              {isVietnamese ? "Bản ghi hình" : "Recordings"}
            </p>
            <p className="text-xs text-ink-soft mt-0.5">
              {isVietnamese ? "Xem lại video đã lưu trữ" : "Watch saved call recordings"}
            </p>
          </div>
        </Link>
      </div>

      {/* Main 2-Column Content */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-6">
          <FeaturedMeetingCard
            meeting={featuredMeeting}
            onCreateMeeting={handleOpenCreate}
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
