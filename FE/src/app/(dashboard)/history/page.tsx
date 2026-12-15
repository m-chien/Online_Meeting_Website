"use client";

import * as React from "react";
import Link from "next/link";
import {
  Users,
  Search,
  Film,
  Clock,
  Calendar,
  Crown,
  Loader2,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { getInitials } from "@/lib/utils";
import { useLanguage } from "@/lib/i18n";
import {
  meetingApi,
  participantApi,
  recordingsApi,
  type ApiMeeting,
  type ApiParticipant,
} from "@/lib/api";

interface HistoryMeetingRow {
  id: string;
  roomId: string;
  title: string;
  description: string;
  apiStatus: ApiMeeting["status"];
  hostName: string;
  hostEmail: string;
  hostAvatar?: string;
  startedAtIso?: string;
  endedAtIso?: string;
  durationLabel: string;
  participantCount: number;
  recordingId?: string;
}

function formatDateTimeFull(iso?: string): string {
  if (!iso) return "—";
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return "—";
  return dt.toLocaleString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function formatDateTimeShort(iso?: string): string {
  if (!iso) return "—";
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return "—";
  return dt.toLocaleString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatDurationRange(startIso?: string, endIso?: string, isVietnamese = true): string {
  if (!startIso || !endIso) return "—";
  const diffSec = Math.round((new Date(endIso).getTime() - new Date(startIso).getTime()) / 1000);
  if (!Number.isFinite(diffSec) || diffSec <= 0) return "—";
  if (diffSec < 60) return isVietnamese ? `${diffSec} giây` : `${diffSec}s`;
  const mins = Math.floor(diffSec / 60);
  const hours = Math.floor(mins / 60);
  const remMins = mins % 60;
  if (hours > 0 && remMins > 0) {
    return isVietnamese ? `${hours} giờ ${remMins} phút` : `${hours}h ${remMins}m`;
  }
  if (hours > 0) {
    return isVietnamese ? `${hours} giờ` : `${hours}h`;
  }
  return isVietnamese ? `${mins} phút` : `${mins}m`;
}

export default function HistoryPage() {
  const [search, setSearch] = React.useState("");
  const { t, isVietnamese } = useLanguage();
  const [historyList, setHistoryList] = React.useState<HistoryMeetingRow[]>([]);
  const [loading, setLoading] = React.useState(true);

  // Detail modal state
  const [detailMeeting, setDetailMeeting] = React.useState<HistoryMeetingRow | null>(null);
  const [detailParticipants, setDetailParticipants] = React.useState<ApiParticipant[]>([]);
  const [loadingDetail, setLoadingDetail] = React.useState(false);

  React.useEffect(() => {
    let active = true;

    Promise.allSettled([
      meetingApi.getHistory({ size: 50 }),
      recordingsApi.listRecordings(),
    ])
      .then(([histRes, recRes]) => {
        if (!active) return;

        const recByCode = new Map<string, string>();
        if (recRes.status === "fulfilled" && recRes.value?.content) {
          for (const rec of recRes.value.content) {
            if (rec.meetingId && !recByCode.has(rec.meetingId.toLowerCase())) {
              recByCode.set(rec.meetingId.toLowerCase(), rec.id);
            }
          }
        }

        const rawMeetings =
          histRes.status === "fulfilled" && histRes.value?.content ? histRes.value.content : [];

        const mapped: HistoryMeetingRow[] = rawMeetings.map((m) => {
          const startIso = m.startedAt || m.scheduledStartAt || m.createdAt;
          const endIso = m.endedAt || m.scheduledEndAt;
          return {
            id: m.id,
            roomId: m.meetingCode,
            title: m.title,
            description: m.description || "",
            apiStatus: m.status,
            hostName: m.host?.fullName || (isVietnamese ? "Chủ phòng" : "Host"),
            hostEmail: m.host?.email || "",
            hostAvatar: m.host?.avatarUrl,
            startedAtIso: startIso,
            endedAtIso: endIso,
            durationLabel: formatDurationRange(startIso, endIso, isVietnamese),
            participantCount:
              typeof m.participantCount === "number" && m.participantCount > 0
                ? m.participantCount
                : 1,
            recordingId: recByCode.get((m.meetingCode || "").toLowerCase()),
          };
        });

        setHistoryList(mapped);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isVietnamese]);

  const handleOpenDetail = async (row: HistoryMeetingRow) => {
    setDetailMeeting(row);
    setDetailParticipants([]);
    setLoadingDetail(true);
    try {
      const list = await participantApi.getParticipants(row.id);
      setDetailParticipants(Array.isArray(list) ? list : []);
    } catch {
      setDetailParticipants([]);
    } finally {
      setLoadingDetail(false);
    }
  };

  const filtered = historyList.filter(
    (m) =>
      m.title.toLowerCase().includes(search.toLowerCase()) ||
      m.hostName.toLowerCase().includes(search.toLowerCase()) ||
      m.roomId.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="px-4 md:px-8 py-6 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-paper-deep text-ink border border-line flex items-center justify-center shrink-0">
            <Film className="w-5 h-5" />
          </div>
          <div className="space-y-0.5">
            <h1 className="text-2xl font-extrabold text-ink tracking-tight">
              {t.historyTitle}
            </h1>
            <p className="text-sm text-ink-soft">{t.historySubtitle}</p>
          </div>
        </div>

        <div className="studio-card px-4 py-2.5 rounded-xl text-xs text-ink-soft self-start sm:self-center">
          <span>{t.totalCallsMonth} </span>
          <strong className="text-ink font-semibold tabular-nums">
            {filtered.length} {isVietnamese ? "cuộc họp" : "sessions"}
          </strong>
        </div>
      </div>

      <div className="studio-card rounded-2xl p-3.5 flex items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-ink-soft absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.searchHistoryPlaceholder}
            className="pl-9 h-9"
          />
        </div>
      </div>

      <div className="studio-card rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-paper-deep/70 text-ink-soft border-b border-line font-medium">
              <tr>
                <th className="py-3 px-4">{t.thSessionTitle}</th>
                <th className="py-3 px-4">{t.thHost}</th>
                <th className="py-3 px-4">{t.thParticipants}</th>
                <th className="py-3 px-4">{isVietnamese ? "Bắt đầu – Kết thúc" : "Start – End"}</th>
                <th className="py-3 px-4">{t.thDuration}</th>
                <th className="py-3 px-4">{t.thRecording}</th>
                <th className="py-3 px-4 text-right">{t.thActions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line text-ink">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-sm text-ink-soft">
                    {isVietnamese ? "Đang tải lịch sử cuộc họp..." : "Loading meeting history..."}
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-sm text-ink-soft">
                    {isVietnamese ? "Chưa có lịch sử cuộc họp đã kết thúc nào." : "No past meetings found."}
                  </td>
                </tr>
              ) : (
                filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-paper-deep/40 transition-colors">
                    <td className="py-3.5 px-4 max-w-xs">
                      <div className="text-sm font-medium text-ink truncate">{item.title}</div>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-[11px] text-ink-soft font-mono">{item.roomId}</span>
                        {item.apiStatus === "CANCELLED" && (
                          <Badge variant="warning" className="text-[10px] py-0">
                            {isVietnamese ? "Đã hủy" : "Cancelled"}
                          </Badge>
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2">
                        <Avatar className="w-6 h-6 border border-line">
                          {item.hostAvatar ? (
                            <AvatarImage src={item.hostAvatar} alt={item.hostName} />
                          ) : null}
                          <AvatarFallback className="text-[9px] bg-paper-deep text-ink">
                            {getInitials(item.hostName)}
                          </AvatarFallback>
                        </Avatar>
                        <span className="text-ink-soft">{item.hostName}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-1.5 text-ink-soft">
                        <Users className="w-3.5 h-3.5 text-accent" />
                        <span>
                          {item.participantCount} {t.attendedCount}
                        </span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-[11px] text-ink-soft tabular-nums">
                      <div>{formatDateTimeShort(item.startedAtIso)}</div>
                      <div className="text-ink-soft/70">→ {formatDateTimeShort(item.endedAtIso)}</div>
                    </td>
                    <td className="py-3.5 px-4 text-ink-soft font-medium">{item.durationLabel}</td>
                    <td className="py-3.5 px-4">
                      {item.recordingId ? (
                        <Link href={`/recordings/${item.recordingId}`}>
                          <Badge variant="success" className="cursor-pointer gap-1">
                            <Film className="w-3 h-3" />
                            {t.watchReplay}
                          </Badge>
                        </Link>
                      ) : (
                        <span className="text-xs text-ink-soft">{t.noRecording}</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => handleOpenDetail(item)}
                        className="h-8 text-xs"
                      >
                        {t.viewSummary}
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Meeting History Detail Modal: Start/End time & full Participants list */}
      <Dialog
        open={!!detailMeeting}
        onOpenChange={(open) => {
          if (!open) {
            setDetailMeeting(null);
            setDetailParticipants([]);
          }
        }}
      >
        <DialogContent className="sm:max-w-[560px] p-6">
          <DialogHeader>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-mono text-xs font-semibold px-2.5 py-0.5 rounded-md bg-accent-soft text-accent border border-accent/25">
                {detailMeeting?.roomId}
              </span>
              {detailMeeting?.apiStatus === "CANCELLED" ? (
                <Badge variant="warning" className="gap-1">
                  <XCircle className="w-3 h-3" />
                  {isVietnamese ? "Đã hủy" : "Cancelled"}
                </Badge>
              ) : (
                <Badge variant="success" className="gap-1">
                  <CheckCircle2 className="w-3 h-3" />
                  {isVietnamese ? "Đã kết thúc" : "Completed"}
                </Badge>
              )}
            </div>
            <DialogTitle className="text-lg font-bold text-ink mt-1">
              {detailMeeting?.title}
            </DialogTitle>
            <DialogDescription>
              {isVietnamese
                ? `Chủ phòng: ${detailMeeting?.hostName || "—"}`
                : `Host: ${detailMeeting?.hostName || "—"}`}
            </DialogDescription>
          </DialogHeader>

          {/* Start / End / Duration Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 py-2">
            <div className="p-3 rounded-xl bg-paper-deep/60 border border-line space-y-1">
              <span className="text-[11px] font-medium text-ink-soft flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-accent" />
                {isVietnamese ? "Thời gian bắt đầu" : "Started at"}
              </span>
              <p className="font-mono text-xs font-semibold text-ink tabular-nums">
                {formatDateTimeFull(detailMeeting?.startedAtIso)}
              </p>
            </div>

            <div className="p-3 rounded-xl bg-paper-deep/60 border border-line space-y-1">
              <span className="text-[11px] font-medium text-ink-soft flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-coral" />
                {isVietnamese ? "Thời gian kết thúc" : "Ended at"}
              </span>
              <p className="font-mono text-xs font-semibold text-ink tabular-nums">
                {formatDateTimeFull(detailMeeting?.endedAtIso)}
              </p>
            </div>

            <div className="p-3 rounded-xl bg-paper-deep/60 border border-line space-y-1">
              <span className="text-[11px] font-medium text-ink-soft flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-accent" />
                {isVietnamese ? "Tổng thời lượng" : "Duration"}
              </span>
              <p className="text-xs font-bold text-ink">{detailMeeting?.durationLabel || "—"}</p>
            </div>
          </div>

          {/* Attendee List */}
          <div className="space-y-2.5 pt-1">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold uppercase tracking-wider text-ink-soft flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-accent" />
                <span>
                  {isVietnamese
                    ? `Danh sách người đã tham gia (${detailParticipants.length})`
                    : `Participants (${detailParticipants.length})`}
                </span>
              </h4>
            </div>

            <div className="max-h-64 overflow-y-auto rounded-xl border border-line bg-paper-deep/30 divide-y divide-line">
              {loadingDetail ? (
                <div className="py-8 flex items-center justify-center gap-2 text-xs text-ink-soft">
                  <Loader2 className="w-4 h-4 animate-spin text-accent" />
                  <span>{isVietnamese ? "Đang tải danh sách thành viên..." : "Loading attendees..."}</span>
                </div>
              ) : detailParticipants.length === 0 ? (
                <div className="py-8 text-center text-xs text-ink-soft">
                  {isVietnamese
                    ? "Không ghi nhận danh sách thành viên chi tiết cho phiên này."
                    : "No detailed participant log recorded for this session."}
                </div>
              ) : (
                detailParticipants.map((p) => (
                  <div
                    key={p.id}
                    className="p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Avatar className="w-8 h-8 border border-line shrink-0">
                        <AvatarFallback className="text-[11px] font-bold bg-accent-soft text-accent">
                          {getInitials(p.displayName)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-semibold text-ink truncate">
                            {p.displayName}
                          </span>
                          {p.role === "HOST" && (
                            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-accent-soft text-accent text-[10px] font-semibold">
                              <Crown className="w-2.5 h-2.5" />
                              {isVietnamese ? "Chủ phòng" : "Host"}
                            </span>
                          )}
                        </div>
                        {p.email && (
                          <p className="text-[11px] text-ink-soft font-mono truncate">{p.email}</p>
                        )}
                      </div>
                    </div>

                    <div className="text-[11px] font-mono text-ink-soft sm:text-right shrink-0 space-y-0.5">
                      <div>
                        {isVietnamese ? "Vào:" : "In:"}{" "}
                        <span className="text-ink">{formatDateTimeShort(p.joinedAt)}</span>
                      </div>
                      <div>
                        {isVietnamese ? "Ra:" : "Out:"}{" "}
                        <span className="text-ink">{formatDateTimeShort(p.leftAt)}</span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <DialogFooter className="gap-2 pt-2">
            {detailMeeting?.recordingId && (
              <Link href={`/recordings/${detailMeeting.recordingId}`}>
                <Button type="button" variant="outline" size="sm" className="gap-1.5 text-xs">
                  <Film className="w-3.5 h-3.5 text-coral" />
                  <span>{isVietnamese ? "Xem bản ghi" : "Watch recording"}</span>
                </Button>
              </Link>
            )}
            <Button
              type="button"
              variant="accent"
              size="sm"
              onClick={() => setDetailMeeting(null)}
              className="text-xs"
            >
              {isVietnamese ? "Đóng" : "Close"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
