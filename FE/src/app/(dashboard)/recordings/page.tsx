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
    toast(isVietnamese ? "Đã chép đường dẫn bản ghi." : "Recording link copied.");
    window.setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="px-4 md:px-8 py-7 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-line">
        <div>
          <span className="font-mono text-[11px] uppercase tracking-widest text-ink-soft block mb-1.5">
            {isVietnamese ? "KHO BẢN GHI" : "RECORDING ARCHIVE"}
          </span>
          <h1 className="font-editorial text-[clamp(2rem,4vw,3.25rem)] font-medium text-ink leading-[1.1] tracking-tight">
            {t.recordingsTitle}
          </h1>
          <p className="text-xs sm:text-sm text-ink-soft mt-1">{t.recordingsSubtitle}</p>
        </div>

        <div className="bg-paper border border-ink shadow-hard-sm flex items-center gap-2 self-start sm:self-end text-xs text-ink-soft px-3.5 py-2 rounded-sm">
          <HardDrive className="w-4 h-4 text-accent" strokeWidth={1.5} />
          <span>
            {t.storageUsed} <strong className="font-mono text-ink font-medium">{recordings.length} tệp</strong>
          </span>
        </div>
      </div>

      <div className="bg-paper border border-ink rounded-sm shadow-hard-sm p-3.5 flex items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-ink-soft absolute left-3 top-1/2 -translate-y-1/2" strokeWidth={1.5} />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.searchRecordingsPlaceholder}
            className="pl-9 bg-paper-deep/45 text-xs h-9"
          />
        </div>
        <Badge variant="accent" className="text-xs">
          {recordings.length} {t.savedRecordingsCount}
        </Badge>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-paper border border-ink rounded-sm shadow-hard p-12 text-center space-y-2">
          <Film className="w-8 h-8 text-ink-soft mx-auto" strokeWidth={1.5} />
          <h3 className="font-editorial text-xl font-medium text-ink">
            {isVietnamese ? "Chưa có bản ghi hình nào" : "No saved recordings yet"}
          </h3>
          <p className="text-xs text-ink-soft">
            {isVietnamese
              ? "Khi bạn bấm Ghi hình trong phòng họp, bản ghi sẽ xuất hiện tại đây."
              : "Recordings captured during meetings will appear here."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((rec) => (
            <div
              key={rec.id}
              className="bg-paper border border-ink rounded-sm shadow-hard overflow-hidden group flex flex-col justify-between"
            >
              <div
                onClick={() => handleOpenPlayer(rec)}
                className="relative h-44 w-full bg-room text-paper border-b border-ink overflow-hidden cursor-pointer flex items-center justify-center"
              >
                <div className="w-12 h-12 rounded-sm bg-accent text-accent-ink border border-ink flex items-center justify-center shadow-hard-room group-hover:translate-x-[1px] group-hover:translate-y-[1px] transition-transform">
                  <Play className="w-5 h-5 ml-0.5" strokeWidth={1.5} />
                </div>

                <div className="absolute bottom-3 right-3 px-2 py-0.5 rounded-sm bg-room-soft text-paper text-[11px] font-mono border border-paper/20">
                  {rec.duration}
                </div>
                <div className="absolute top-3 left-3 px-2 py-0.5 rounded-sm bg-room-soft text-paper text-[11px] font-mono border border-paper/20">
                  {rec.fileSize}
                </div>
              </div>

              <div className="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <h3
                    onClick={() => handleOpenPlayer(rec)}
                    className="font-editorial text-lg font-medium text-ink group-hover:text-accent transition-colors line-clamp-1 cursor-pointer"
                  >
                    {rec.title}
                  </h3>
                  <p className="text-xs text-ink-soft mt-1">
                    {t.recordedBy} {rec.hostName}
                  </p>

                  <div className="flex items-center gap-4 mt-3 font-mono text-[11px] text-ink-soft">
                    <span className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5" strokeWidth={1.5} />
                      {rec.date}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Eye className="w-3.5 h-3.5 text-accent" strokeWidth={1.5} />
                      {rec.views} {t.viewsCount}
                    </span>
                  </div>
                </div>

                <div className="mt-4 pt-3.5 border-t border-line flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleShare(rec)}
                      title={t.shareRecording}
                      className="px-2.5 py-1.5 rounded-sm border border-line bg-paper hover:border-ink text-ink-soft hover:text-ink text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      {copiedId === rec.id ? (
                        <Check className="w-3.5 h-3.5 text-moss" strokeWidth={1.5} />
                      ) : (
                        <Share2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                      )}
                      <span>{t.shareRecording}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDownloadFile(rec)}
                      title={t.exportRecording}
                      className="px-2.5 py-1.5 rounded-sm border border-line bg-paper hover:border-ink text-ink-soft hover:text-ink text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" strokeWidth={1.5} />
                      <span>{t.exportRecording}</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleDelete(rec.id)}
                    title={t.deleteRecording}
                    className="p-2 rounded-sm text-ink-soft hover:text-danger hover:bg-danger/10 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" strokeWidth={1.5} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog
        open={!!selectedRecording}
        onOpenChange={(open) => !open && setSelectedRecording(null)}
      >
        <DialogContent className="sm:max-w-3xl p-0 overflow-hidden bg-room border-paper/20 text-paper rounded-sm">
          <div className="relative aspect-video bg-black flex items-center justify-center overflow-hidden">
            {selectedRecording?.downloadUrl ? (
              <video
                src={selectedRecording.downloadUrl}
                controls
                autoPlay
                className="w-full h-full object-contain"
              />
            ) : (
              <div className="flex flex-col items-center justify-center p-6 text-center space-y-2">
                <Film className="w-10 h-10 text-accent" strokeWidth={1.5} />
                <p className="font-editorial text-lg font-medium">{selectedRecording?.title}</p>
                <p className="text-xs text-paper/65 font-mono">
                  {isVietnamese ? "Thời lượng:" : "Duration:"} {selectedRecording?.duration}
                </p>
              </div>
            )}
          </div>

          <div className="p-4 bg-room-soft flex items-center justify-between border-t border-paper/15">
            <div>
              <h4 className="font-editorial text-base font-medium">{selectedRecording?.title}</h4>
              <p className="text-xs text-paper/65">
                {t.recordedBy} {selectedRecording?.hostName} · {selectedRecording?.date}
              </p>
            </div>

            <Button
              size="sm"
              variant="accent"
              onClick={() => setSelectedRecording(null)}
              className="text-xs"
            >
              {t.closeReplay}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
