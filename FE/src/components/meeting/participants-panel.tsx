"use client";

import * as React from "react";
import {
  Users,
  Mic,
  MicOff,
  Video,
  VideoOff,
  Crown,
  Search,
  UserPlus,
  VolumeX,
  X,
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Participant } from "@/types";
import { getInitials } from "@/lib/utils";
import { useLanguage } from "@/lib/i18n";

interface ParticipantsPanelProps {
  participants: Participant[];
  onClose: () => void;
  onMuteAll?: () => void;
  onInvite?: () => void;
}

export function ParticipantsPanel({
  participants,
  onClose,
  onMuteAll,
  onInvite,
}: ParticipantsPanelProps) {
  const [search, setSearch] = React.useState("");
  const { t, isVietnamese } = useLanguage();

  const filtered = participants.filter((p) =>
    p.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="w-80 sm:w-96 bg-[#1E2D3E] border-l border-white/10 flex flex-col h-full text-white shrink-0 z-20">
      {/* Panel Header */}
      <div className="p-4 border-b border-white/10 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Users className="w-4 h-4 text-[#D4A477]" />
          <h3 className="text-sm font-bold">
            {t.participantsPanelTitle} ({participants.length})
          </h3>
        </div>
        <button
          onClick={onClose}
          className="p-1 rounded-lg text-white/60 hover:text-white hover:bg-white/10"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Host Controls */}
      <div className="p-3 border-b border-white/10 flex items-center gap-2">
        <Button
          size="sm"
          variant="outline"
          onClick={onMuteAll}
          className="flex-1 bg-white/5 border-white/15 text-white hover:bg-white/10 text-xs h-8"
        >
          <VolumeX className="w-3.5 h-3.5 mr-1 text-[#D77F7F]" />
          <span>{t.muteAllBtn}</span>
        </Button>
        <Button
          size="sm"
          onClick={onInvite}
          className="flex-1 bg-[#293B52] text-white hover:bg-[#344A66] text-xs h-8 border border-white/10"
        >
          <UserPlus className="w-3.5 h-3.5 mr-1" />
          <span>{isVietnamese ? "Mời thêm" : "Invite"}</span>
        </Button>
      </div>

      {/* Search Input */}
      <div className="p-3 border-b border-white/10">
        <div className="relative">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-white/50" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={isVietnamese ? "Tìm kiếm người tham gia..." : "Search participants..."}
            className="h-8 pl-8 text-xs bg-white/5 border-white/10 text-white placeholder-white/40 focus-visible:ring-1 focus-visible:ring-[#D4A477]"
          />
        </div>
      </div>

      {/* Participants List */}
      <div className="flex-1 overflow-y-auto divide-y divide-white/5 p-2">
        {filtered.map((p) => {
          const isSelf = p.id === "user-current";

          return (
            <div
              key={p.id}
              className="py-2.5 px-3 flex items-center justify-between hover:bg-white/5 rounded-xl transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <Avatar className="w-8 h-8 ring-1 ring-white/10">
                  <AvatarImage src={p.avatar} />
                  <AvatarFallback className="bg-[#293B52] text-white text-[10px]">
                    {getInitials(p.name)}
                  </AvatarFallback>
                </Avatar>

                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-semibold truncate">
                      {p.name}
                    </span>
                    {isSelf && (
                      <span className="text-[10px] text-white/50">({t.youBadge})</span>
                    )}
                  </div>
                  <div className="flex items-center gap-1 text-[10px] text-white/60">
                    {p.role === "Host" && (
                      <span className="text-[#D4A477] flex items-center gap-0.5">
                        <Crown className="w-3 h-3" /> {t.hostBadge}
                      </span>
                    )}
                    {p.role === "Co-host" && <span>Co-host</span>}
                    {p.role === "Participant" && <span>{isVietnamese ? "Thành viên" : "Participant"}</span>}
                  </div>
                </div>
              </div>

              {/* Status Icons */}
              <div className="flex items-center gap-2">
                {p.isMuted ? (
                  <MicOff className="w-4 h-4 text-[#D77F7F]" />
                ) : (
                  <Mic className="w-4 h-4 text-[#739B85]" />
                )}
                {p.isCameraOff ? (
                  <VideoOff className="w-4 h-4 text-[#D77F7F]" />
                ) : (
                  <Video className="w-4 h-4 text-white/70" />
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
