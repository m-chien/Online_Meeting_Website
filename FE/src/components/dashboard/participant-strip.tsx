"use client";

import * as React from "react";
import { Mic, MicOff, Crown } from "lucide-react";
import { Participant } from "@/types";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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
      <div className="flex items-center justify-between mb-2.5">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-[#263345] uppercase tracking-wider">
            {t.participantsTitle}
          </span>
          <span className="text-xs text-[#7B8795] font-mono">
            ({participants.length})
          </span>
        </div>
        <span className="text-[11px] text-[#739B85] font-medium flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-[#739B85]" />
          {isVietnamese ? "Độ trễ thấp (14ms)" : "Low Latency (14ms)"}
        </span>
      </div>

      {/* Horizontal Participant Cards Carousel / Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5">
        {participants.map((p) => {
          const isSpeaking = p.isSpeaking;

          return (
            <div
              key={p.id}
              onClick={() => onSelectParticipant?.(p)}
              className={`relative flex flex-col items-center justify-between p-3 rounded-xl bg-white border transition-all duration-200 cursor-pointer group hover:shadow-xs ${
                isSpeaking
                  ? "border-[#739B85] ring-2 ring-[#739B85]/20 shadow-xs"
                  : "border-[#E5E9EE] hover:border-[#D3DFED]"
              }`}
            >
              {/* Host indicator badge if applicable */}
              {p.role === "Host" && (
                <span
                  title="Meeting Host"
                  className="absolute top-2 right-2 text-[#D4A477]"
                >
                  <Crown className="w-3.5 h-3.5" />
                </span>
              )}

              {/* Avatar with speaking wave */}
              <div className="relative mt-1 mb-2">
                <Avatar
                  className={`w-12 h-12 transition-transform duration-200 group-hover:scale-105 ${
                    isSpeaking
                      ? "ring-2 ring-[#739B85] ring-offset-2 ring-offset-white"
                      : "ring-1 ring-[#E5E9EE]"
                  }`}
                >
                  <AvatarImage src={p.avatar} alt={p.name} />
                  <AvatarFallback className="bg-[#E8EEF5] text-[#293B52] font-semibold text-xs">
                    {getInitials(p.name)}
                  </AvatarFallback>
                </Avatar>

                {/* Speaking indicator dot */}
                {isSpeaking && (
                  <span className="absolute -bottom-0.5 -right-0.5 flex h-3.5 w-3.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#739B85] opacity-75" />
                    <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-[#739B85] border-2 border-white" />
                  </span>
                )}
              </div>

              {/* Participant Name & Status */}
              <div className="w-full text-center">
                <p className="text-xs font-semibold text-[#263345] truncate w-full">
                  {p.name}
                </p>
                <div className="flex items-center justify-center gap-1 mt-1 text-[11px] text-[#7B8795]">
                  {p.isMuted ? (
                    <span className="flex items-center gap-1 text-[#D77F7F]">
                      <MicOff className="w-3 h-3" />
                      <span>Muted</span>
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 text-[#739B85]">
                      <Mic className="w-3 h-3" />
                      <span>{isSpeaking ? "Speaking" : "Active"}</span>
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

