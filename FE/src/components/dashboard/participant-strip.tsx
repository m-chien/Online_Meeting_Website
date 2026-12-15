"use client";

import * as React from "react";
import { Mic, MicOff, Crown } from "lucide-react";
import { Participant } from "@/types";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { VoiceWaveBars } from "@/components/ui/brand-icons";
import { getInitials } from "@/lib/utils";
import { useLanguage } from "@/lib/i18n";

interface ParticipantStripProps {
  participants: Participant[];
  onSelectParticipant?: (participant: Participant) => void;
}

export function ParticipantStrip({
  participants,
  onSelectParticipant,
}: ParticipantStripProps) {
  const { t, isVietnamese } = useLanguage();
  return (
    <div className="w-full space-y-3">
      <div className="flex items-center justify-between px-0.5">
        <div className="flex items-center gap-2">
          <span className="text-sm font-bold text-ink">
            {t.participantsTitle}
          </span>
          <span className="px-2.5 py-0.5 rounded-full bg-accent-soft text-accent text-xs font-bold tabular-nums">
            {participants.length}
          </span>
        </div>
        <span className="text-xs font-medium text-ink-soft flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-moss tally-ready" />
          {isVietnamese ? "Đang trực tuyến" : "Online"}
        </span>
      </div>

      {participants.length === 0 ? (
        <div className="studio-card border-dashed rounded-2xl p-5 text-center text-xs text-ink-soft">
          {isVietnamese
            ? "Chưa có thành viên nào đang trong phòng họp."
            : "No participants in the meeting yet."}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
          {participants.map((p) => {
            const isSpeaking = p.isSpeaking;

            return (
              <div
                key={p.id}
                onClick={() => onSelectParticipant?.(p)}
                className={`studio-card studio-card-hover rounded-2xl relative flex flex-col items-center justify-between p-3.5 cursor-pointer ${
                  isSpeaking ? "border-accent ring-2 ring-accent/25" : ""
                }`}
              >
                {p.role === "Host" && (
                  <span
                    title={isVietnamese ? "Chủ phòng" : "Meeting Host"}
                    className="absolute top-2.5 right-2.5 text-amber-500"
                  >
                    <Crown className="w-3.5 h-3.5" />
                  </span>
                )}

                <div className="relative mt-1 mb-2.5">
                  <Avatar
                    className={`w-12 h-12 border-2 ${
                      isSpeaking ? "border-accent" : "border-line"
                    }`}
                  >
                    {p.avatar ? <AvatarImage src={p.avatar} alt={p.name} /> : null}
                    <AvatarFallback className="bg-accent-soft text-accent text-xs font-bold">
                      {getInitials(p.name)}
                    </AvatarFallback>
                  </Avatar>

                  {isSpeaking && (
                    <span className="absolute -bottom-1 -right-1 px-1.5 py-0.5 rounded-full bg-accent flex items-center shadow-sm">
                      <VoiceWaveBars className="h-2.5" barClassName="bg-white" />
                    </span>
                  )}
                </div>

                <div className="w-full text-center">
                  <p className="text-xs font-semibold text-ink truncate w-full">{p.name}</p>
                  <div className="flex items-center justify-center gap-1 mt-1 text-[11px] font-medium">
                    {p.isMuted ? (
                      <span className="flex items-center gap-1 text-coral">
                        <MicOff className="w-3 h-3" />
                        <span>{isVietnamese ? "Tắt mic" : "Muted"}</span>
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-accent">
                        <Mic className="w-3 h-3" />
                        <span>
                          {isSpeaking
                            ? isVietnamese
                              ? "Đang nói"
                              : "Speaking"
                            : isVietnamese
                            ? "Sẵn sàng"
                            : "Active"}
                        </span>
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
