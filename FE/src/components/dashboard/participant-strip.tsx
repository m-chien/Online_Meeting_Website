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
    <div className="w-full">
      <div className="flex items-center justify-between mb-3 px-0.5">
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs font-medium text-ink uppercase tracking-wider">
            {t.participantsTitle}
          </span>
          <span className="px-2 py-0.5 rounded-sm bg-paper-deep text-ink border border-line text-[11px] font-mono">
            {participants.length}
          </span>
        </div>
        <span className="font-mono text-[11px] text-ink-soft flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-moss" />
          {isVietnamese ? "Sẵn sàng kết nối" : "Ready"}
        </span>
      </div>

      {participants.length === 0 ? (
        <div className="border border-dashed border-line rounded-sm p-5 text-center text-xs text-ink-soft">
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
                className={`bg-paper border rounded-sm relative flex flex-col items-center justify-between p-3.5 cursor-pointer transition-colors ${
                  isSpeaking ? "border-accent shadow-hard-sm" : "border-ink hover:bg-paper-deep/50"
                }`}
              >
                {p.role === "Host" && (
                  <span
                    title={isVietnamese ? "Chủ phòng" : "Meeting Host"}
                    className="absolute top-2 right-2 text-accent"
                  >
                    <Crown className="w-3.5 h-3.5" strokeWidth={1.5} />
                  </span>
                )}

                <div className="relative mt-1 mb-2.5">
                  <Avatar
                    className={`w-12 h-12 border ${
                      isSpeaking ? "border-accent" : "border-ink/40"
                    }`}
                  >
                    {p.avatar ? <AvatarImage src={p.avatar} alt={p.name} /> : null}
                    <AvatarFallback className="bg-paper-deep text-ink font-mono text-xs font-medium">
                      {getInitials(p.name)}
                    </AvatarFallback>
                  </Avatar>

                  {isSpeaking && (
                    <span className="absolute -bottom-1 -right-1 px-1 py-0.5 rounded-sm bg-accent border border-ink flex items-center">
                      <VoiceWaveBars className="h-2.5" barClassName="bg-accent-ink" />
                    </span>
                  )}
                </div>

                <div className="w-full text-center">
                  <p className="text-xs font-medium text-ink truncate w-full">{p.name}</p>
                  <div className="flex items-center justify-center gap-1 mt-1 font-mono text-[10px]">
                    {p.isMuted ? (
                      <span className="flex items-center gap-1 text-danger">
                        <MicOff className="w-3 h-3" strokeWidth={1.5} />
                        <span>{isVietnamese ? "Tắt mic" : "Muted"}</span>
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-moss">
                        <Mic className="w-3 h-3" strokeWidth={1.5} />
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
