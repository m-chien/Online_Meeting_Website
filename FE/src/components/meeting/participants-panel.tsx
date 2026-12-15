"use client";

import * as React from "react";
import { useAutoAnimate } from "@formkit/auto-animate/react";
import {
  Users,
  Mic,
  MicOff,
  Video,
  VideoOff,
  Crown,
  Search,
  UserPlus,
  UserX,
  VolumeX,
  Hand,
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
  waitingParticipants?: Participant[];
  onAdmit?: (id: string) => void;
  onReject?: (id: string) => void;
  canModerate?: boolean;
  onKick?: (id: string, name: string) => void;
}

export function ParticipantsPanel({
  participants,
  onClose,
  onMuteAll,
  onInvite,
  waitingParticipants,
  onAdmit,
  onReject,
  canModerate = false,
  onKick,
}: ParticipantsPanelProps) {
  const [search, setSearch] = React.useState("");
  const [listRef] = useAutoAnimate<HTMLDivElement>({ duration: 180 });
  const { t, isVietnamese } = useLanguage();

  const filtered = participants.filter((p) =>
    p.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <aside className="w-80 sm:w-96 bg-paper border-l border-line flex flex-col h-full text-ink shrink-0 z-20">
      <div className="p-4 border-b border-line flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Users className="w-4 h-4 text-accent" />
          <h3 className="text-sm font-bold text-ink">
            {t.participantsPanelTitle} ({participants.length})
          </h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng danh sách"
          className="p-1.5 rounded-lg text-ink-soft hover:text-ink hover:bg-paper-deep transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="p-3 border-b border-line flex items-center gap-2">
        <Button
          size="sm"
          variant="outline"
          onClick={onMuteAll}
          className="flex-1 text-xs h-8"
        >
          <VolumeX className="w-3.5 h-3.5 mr-1 text-coral" />
          <span>{t.muteAllBtn}</span>
        </Button>
        <Button size="sm" variant="accent" onClick={onInvite} className="flex-1 text-xs h-8">
          <UserPlus className="w-3.5 h-3.5 mr-1" />
          <span>{isVietnamese ? "Mời thêm" : "Invite"}</span>
        </Button>
      </div>

      <div className="p-3 border-b border-line">
        <div className="relative">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-ink-soft" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={isVietnamese ? "Tìm kiếm người tham gia..." : "Search participants..."}
            className="h-9 pl-8 text-xs"
          />
        </div>
      </div>

      <div ref={listRef} className="flex-1 overflow-y-auto divide-y divide-line/60 p-2.5">
        {waitingParticipants && waitingParticipants.length > 0 && (
          <div className="mb-3 p-3 bg-accent-soft/60 border border-accent/25 rounded-xl space-y-2.5">
            <div className="flex items-center justify-between text-xs font-semibold text-accent">
              <span>
                {isVietnamese ? "Phòng chờ duyệt" : "Waiting room"} ({waitingParticipants.length})
              </span>
            </div>
            {waitingParticipants.map((wp) => (
              <div key={wp.id} className="flex items-center justify-between gap-2 py-1">
                <span className="text-xs truncate font-semibold text-ink">{wp.name}</span>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onAdmit?.(wp.id)}
                    className="px-2.5 py-1 rounded-lg bg-accent hover:bg-accent/90 text-accent-ink text-xs font-semibold cursor-pointer"
                  >
                    {isVietnamese ? "Duyệt" : "Admit"}
                  </button>
                  <button
                    type="button"
                    onClick={() => onReject?.(wp.id)}
                    aria-label="Từ chối"
                    className="p-1.5 rounded-lg bg-paper border border-line hover:bg-coral-soft text-ink-soft hover:text-coral text-xs cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {filtered.map((p) => {
          const isSelf = p.id === "user-current";

          return (
            <div
              key={p.id}
              className="py-2.5 px-3 flex items-center justify-between hover:bg-paper-deep/55 rounded-xl transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <Avatar className="w-9 h-9 border border-line">
                  {p.avatar ? <AvatarImage src={p.avatar} alt={p.name} /> : null}
                  <AvatarFallback className="bg-accent-soft text-accent text-xs font-bold">
                    {getInitials(p.name)}
                  </AvatarFallback>
                </Avatar>

                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-semibold text-ink truncate">{p.name}</span>
                    {isSelf && (
                      <span className="text-[11px] text-ink-soft">({t.youBadge})</span>
                    )}
                  </div>
                  <div className="flex items-center gap-1 text-[11px] text-ink-soft mt-0.5">
                    {p.role === "Host" && (
                      <span className="text-accent flex items-center gap-1 font-semibold">
                        <Crown className="w-3 h-3" /> {t.hostBadge}
                      </span>
                    )}
                    {p.role === "Co-host" && <span>Co-host</span>}
                    {p.role === "Participant" && (
                      <span>{isVietnamese ? "Thành viên" : "Participant"}</span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {p.isHandRaised && (
                  <span
                    title={isVietnamese ? "Đang giơ tay" : "Hand raised"}
                    className="p-1 rounded-md bg-accent-soft text-accent"
                  >
                    <Hand className="w-3.5 h-3.5" />
                  </span>
                )}
                {p.isMuted ? (
                  <MicOff className="w-4 h-4 text-coral" />
                ) : (
                  <Mic className="w-4 h-4 text-moss" />
                )}
                {p.isCameraOff ? (
                  <VideoOff className="w-4 h-4 text-coral" />
                ) : (
                  <Video className="w-4 h-4 text-ink-soft" />
                )}
                {canModerate && !isSelf && onKick && (
                  <button
                    type="button"
                    onClick={() => onKick(p.id, p.name)}
                    title={isVietnamese ? "Mời rời phòng" : "Remove participant"}
                    aria-label={isVietnamese ? `Mời ${p.name} rời phòng` : `Remove ${p.name}`}
                    className="p-1 rounded-md text-ink-soft hover:text-coral hover:bg-coral-soft transition-colors cursor-pointer"
                  >
                    <UserX className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </aside>
  );
}
