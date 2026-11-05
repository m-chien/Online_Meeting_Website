"use client";

import * as React from "react";
import { Calendar as CalendarIcon, Wifi } from "lucide-react";
import { FeaturedMeetingCard } from "@/components/dashboard/featured-meeting-card";
import { ParticipantStrip } from "@/components/dashboard/participant-strip";
import { MeetingInsights } from "@/components/dashboard/meeting-insights";
import { DashboardChatRoom } from "@/components/dashboard/dashboard-chat-room";
import { PromoCard } from "@/components/dashboard/promo-card";
import { currentFeaturedMeeting } from "@/data/mock-data";
import { Participant } from "@/types";
import { useLanguage } from "@/lib/i18n";

export default function DashboardPage() {
  const [featuredMeeting, setFeaturedMeeting] = React.useState(currentFeaturedMeeting);
  const { t, isVietnamese } = useLanguage();
  const currentDate = isVietnamese ? "Thứ Năm, 5 tháng 11, 2026" : "Thursday, November 5, 2026";

  const handleSelectParticipant = (p: Participant) => {
    setFeaturedMeeting((prev) => ({
      ...prev,
      participants: prev.participants.map((item) => ({
        ...item,
        isSpeaking: item.id === p.id,
      })),
    }));
  };

  return (
    <div className="px-4 md:px-8 py-6 max-w-7xl mx-auto space-y-6">
      {/* Top Greeting Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#263345] tracking-tight">
              {t.greeting}, Alex
            </h1>
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-[#EBF2EE] text-[#739B85]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#739B85] mr-1.5 animate-pulse" />
              {t.statusOnline}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-[#7B8795] mt-1">
            {t.dashboardSubtitle}
          </p>
        </div>

        {/* Date & Network Telemetry Pill */}
        <div className="flex items-center gap-3 self-start sm:self-center">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white border border-[#E5E9EE] text-xs text-[#7B8795] shadow-2xs">
            <CalendarIcon className="w-3.5 h-3.5 text-[#293B52]" />
            <span className="font-medium text-[#263345]">{currentDate}</span>
          </div>

          <div className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-[#E5E9EE] text-xs text-[#739B85] shadow-2xs">
            <Wifi className="w-3.5 h-3.5" />
            <span className="font-medium">HD 60fps</span>
          </div>
        </div>
      </div>

      {/* 2-Column Responsive Dashboard Body */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Main Central Meeting Area (8 columns on lg) */}
        <div className="lg:col-span-8 space-y-6">
          {/* Featured Meeting Card */}
          <FeaturedMeetingCard meeting={featuredMeeting} />

          {/* Participant Thumbnails Strip */}
          <ParticipantStrip
            participants={featuredMeeting.participants}
            onSelectParticipant={handleSelectParticipant}
          />

          {/* Meeting Insights */}
          <MeetingInsights />
        </div>

        {/* Right Sidebar (Chat & Activity - 4 columns on lg) */}
        <div className="lg:col-span-4 space-y-6">
          {/* Chat Room */}
          <DashboardChatRoom />

          {/* Promotional / Pro Feature Card */}
          <PromoCard />
        </div>
      </div>
    </div>
  );
}

