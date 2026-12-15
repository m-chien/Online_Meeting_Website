"use client";

import * as React from "react";
import { Play, Download, Trash2, HardDrive, Calendar, Search, Eye, Share2, Check, Film } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Recording } from "@/types";
import { useLanguage } from "@/lib/i18n";
import { getApiBaseUrl, recordingsApi, ApiRecording } from "@/lib/api";

export default function RecordingsPage() {
  const { t, isVietnamese } = useLanguage();
  const [recordings, setRecordings] = React.useState<Recording[]>([]);
  const [search, setSearch] = React.useState("");
  const [selectedRecording, setSelectedRecording] = React.useState<Recording | null>(null);
  const [videoError, setVideoError] = React.useState(false);
  const [copiedId, setCopiedId] = React.useState<string | null>(null);

  React.useEffect(() => {
    recordingsApi
      .listRecordings()
      .then((res) => {
        if (res?.content && res.content.length > 0) {
          const base = getApiBaseUrl();
          const mapped: Recording[] = res.content.map((r: ApiRecording) => ({
            id: r.id,
            meetingId: r.meetingId,
            title: r.title,
            hostName: r.hostName,
            date: r.createdAt
              ? new Date(r.createdAt).toLocaleDateString("vi-VN")
              : isVietnamese
              ? "Hôm nay"
              : "Today",
            duration: r.duration,
            fileSize: r.fileSize,
            thumbnail: "",
            views: r.views,
            downloadUrl: `${base}/recordings/${r.id}/stream`,
          }));
          setRecordings(mapped);
        } else {
          setRecordings([]);
        }
      })
      .catch(() => setRecordings([]));
  }, [isVietnamese]);

  const handleOpenPlayer = (rec: Recording) => {
    setVideoError(false);
    setSelectedRecording(rec);
    recordingsApi
      .getRecording(rec.id)
      .then((updated) => {
        if (updated) {
          setRecordings((prev) =>
            prev.map((item) =>
              item.id === rec.id ? { ...item, views: updated.views } : item
            )
          );
        }
      })
      .catch(() => {});
  };

  const handleDownloadFile = (rec: Recording) => {
    const url = `${getApiBaseUrl()}/recordings/${rec.id}/download`;
    const link = document.createElement("a");
    link.href = url;
    link.download = `meetspace-${rec.meetingId || rec.id}.webm`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success(isVietnamese ? "Đang tải tệp bản ghi..." : "Downloading recording...");
  };

  const filtered = recordings.filter(
    (r) =>
      r.title.toLowerCase().includes(search.toLowerCase()) ||
      r.hostName.toLowerCase().includes(search.toLowerCase())
  );

  const handleDelete = (id: string) => {
    recordingsApi.deleteRecording(id).catch(() => {});
    setRecordings((prev) => prev.filter((r) => r.id !== id));
    if (selectedRecording?.id === id) {
      setSelectedRecording(null);
    }
  };

  const handleShare = (rec: Recording) => {
    const url =
      typeof window !== "undefined"
        ? `${window.location.origin}/recordings/${rec.id}`
        : `/recordings/${rec.id}`;
    navigator.clipboard.writeText(url);
    setCopiedId(rec.id);
    toast.success(isVietnamese ? "Đã sao chép đường dẫn bản ghi" : "Recording link copied");
    window.setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="px-4 md:px-8 py-6 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-coral-soft text-[#A34B42] dark:text-[#E59990] border border-coral/25 flex items-center justify-center shrink-0">
            <Film className="w-5 h-5" />
          </div>
          <div className="space-y-0.5">
            <h1 className="text-2xl font-extrabold text-ink tracking-tight">
              {t.recordingsTitle}
            </h1>
            <p className="text-sm text-ink-soft">{t.recordingsSubtitle}</p>
          </div>
        </div>

        <div className="studio-card flex items-center gap-2 self-start sm:self-center text-xs text-ink-soft px-4 py-2.5 rounded-xl">
          <HardDrive className="w-4 h-4 text-coral" />
          <span>
            {t.storageUsed}{" "}
            <strong className="font-semibold text-ink tabular-nums">
              {recordings.length} {isVietnamese ? "tệp" : "files"}
            </strong>
          </span>
        </div>
      </div>

      <div className="studio-card rounded-2xl p-3.5 flex items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-ink-soft absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.searchRecordingsPlaceholder}
            className="pl-9 h-9"
          />
        </div>
        <Badge variant="accent">
          {recordings.length} {t.savedRecordingsCount}
        </Badge>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-paper border border-line rounded-xl py-16 px-6 text-center space-y-2.5">
          <div className="w-12 h-12 rounded-xl bg-paper-deep text-ink-soft flex items-center justify-center mx-auto">
            <Film className="w-5 h-5" />
          </div>
          <h3 className="text-base font-semibold text-ink">
            {isVietnamese ? "Chưa có bản ghi hình nào" : "No saved recordings yet"}
          </h3>
          <p className="text-sm text-ink-soft max-w-sm mx-auto">
            {isVietnamese
              ? "Khi bạn bấm Ghi hình trong phòng họp, video sẽ tự động lưu tại đây."
              : "Recordings captured during meetings will appear here."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((rec) => (
            <div
              key={rec.id}
              className="studio-card studio-card-hover rounded-2xl overflow-hidden group flex flex-col justify-between"
            >
              <div
                onClick={() => handleOpenPlayer(rec)}
                className="relative h-44 w-full bg-[#F2DFDD] dark:bg-[#342422] border-b border-line overflow-hidden cursor-pointer flex items-center justify-center"
              >
                <div className="studio-blueprint-grid absolute inset-0 pointer-events-none opacity-85" />
                <div className="relative z-10 w-44 h-26 rounded-xl bg-paper/92 border border-line shadow-sm flex items-center justify-center transition-transform duration-250 group-hover:scale-105">
                  <div className="w-12 h-12 rounded-full studio-btn-live text-coral-ink flex items-center justify-center">
                    <Play className="w-5 h-5 ml-0.5 fill-current" />
                  </div>
                </div>

                <div className="absolute bottom-3 right-3 px-2 py-0.5 rounded-md bg-paper/90 border border-line text-ink text-[11px] font-mono tabular-nums">
                  {rec.duration}
                </div>
                <div className="absolute top-3 left-3 px-2 py-0.5 rounded-md bg-paper/90 border border-line text-ink-soft text-[11px] font-mono">
                  {rec.fileSize}
                </div>
              </div>

              <div className="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <h3
                    onClick={() => handleOpenPlayer(rec)}
                    className="text-base font-semibold text-ink group-hover:text-accent transition-colors line-clamp-1 cursor-pointer"
                  >
                    {rec.title}
                  </h3>
                  <p className="text-xs text-ink-soft mt-1">
                    {t.recordedBy} {rec.hostName}
                  </p>

                  <div className="flex items-center gap-4 mt-3 text-xs text-ink-soft">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5" />
                      {rec.date}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Eye className="w-3.5 h-3.5 text-accent" />
                      {rec.views} {t.viewsCount}
                    </span>
                  </div>
                </div>

                <div className="mt-4 pt-3.5 border-t border-line flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleShare(rec)}
                      className="h-8 text-xs gap-1.5"
                    >
                      {copiedId === rec.id ? (
                        <Check className="w-3.5 h-3.5 text-moss" />
                      ) : (
                        <Share2 className="w-3.5 h-3.5" />
                      )}
                      <span>{t.shareRecording}</span>
                    </Button>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleDownloadFile(rec)}
                      className="h-8 text-xs gap-1.5"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>{t.exportRecording}</span>
                    </Button>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleDelete(rec.id)}
                    title={t.deleteRecording}
                    className="p-2 rounded-lg text-ink-soft hover:text-danger hover:bg-danger/10 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog
        open={!!selectedRecording}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedRecording(null);
            setVideoError(false);
          }
        }}
      >
        <DialogContent className="sm:max-w-3xl p-0 overflow-hidden bg-paper border-line text-ink rounded-2xl">
          <div className="relative aspect-video bg-[#1B1715] flex items-center justify-center overflow-hidden">
            {selectedRecording?.downloadUrl && !videoError ? (
              <video
                key={selectedRecording.id}
                src={selectedRecording.downloadUrl}
                controls
                playsInline
                preload="metadata"
                autoPlay
                onError={() => setVideoError(true)}
                className="w-full h-full object-contain"
              />
            ) : (
              <div className="flex flex-col items-center justify-center p-6 text-center space-y-2.5 text-white">
                <Film className="w-10 h-10 text-coral" />
                <p className="text-base font-semibold">{selectedRecording?.title}</p>
                <p className="text-xs text-white/70 max-w-sm">
                  {videoError
                    ? isVietnamese
                      ? "Trình duyệt không phát được định dạng video này. Bạn có thể tải tệp về máy để xem."
                      : "Your browser could not play this recording directly. You can download the file instead."
                    : `${isVietnamese ? "Thời lượng:" : "Duration:"} ${selectedRecording?.duration}`}
                </p>
              </div>
            )}
          </div>

          <div className="p-4 bg-paper flex flex-wrap items-center justify-between gap-3 border-t border-line">
            <div className="min-w-0">
              <h4 className="text-sm font-semibold text-ink truncate">{selectedRecording?.title}</h4>
              <p className="text-xs text-ink-soft">
                {t.recordedBy} {selectedRecording?.hostName} · {selectedRecording?.date} ·{" "}
                <span className="font-mono">{selectedRecording?.duration}</span>
              </p>
            </div>

            <div className="flex items-center gap-2">
              {selectedRecording && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleDownloadFile(selectedRecording)}
                  className="text-xs gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{t.exportRecording}</span>
                </Button>
              )}
              <Button
                size="sm"
                variant="accent"
                onClick={() => setSelectedRecording(null)}
                className="text-xs"
              >
                {t.closeReplay}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
