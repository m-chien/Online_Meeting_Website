"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Calendar, Download, Eye, Film, Share2, Check } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { getApiBaseUrl, recordingsApi, type ApiRecording } from "@/lib/api";
import { useLanguage } from "@/lib/i18n";

export default function RecordingDetailPage() {
  const params = useParams();
  const id = params?.id as string;
  const { isVietnamese } = useLanguage();

  const [recording, setRecording] = React.useState<ApiRecording | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [notFound, setNotFound] = React.useState(false);
  const [copied, setCopied] = React.useState(false);
  const [videoError, setVideoError] = React.useState(false);

  React.useEffect(() => {
    if (!id) return;
    let active = true;
    recordingsApi
      .getRecording(id)
      .then((res) => {
        if (!active) return;
        setRecording(res);
        setVideoError(false);
      })
      .catch(() => {
        if (active) setNotFound(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  const handleCopyShare = () => {
    if (typeof window === "undefined") return;
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    toast.success(isVietnamese ? "Đã sao chép liên kết bản ghi" : "Recording link copied");
    window.setTimeout(() => setCopied(false), 2000);
  };

  if (loading) {
    return (
      <div className="px-4 md:px-8 py-12 max-w-5xl mx-auto text-sm text-ink-soft">
        {isVietnamese ? "Đang tải bản ghi..." : "Loading recording..."}
      </div>
    );
  }

  if (notFound || !recording) {
    return (
      <div className="px-4 md:px-8 py-12 max-w-3xl mx-auto">
        <div className="bg-paper border border-line rounded-xl p-10 space-y-4 text-center">
          <div className="w-12 h-12 rounded-xl bg-paper-deep text-ink-soft flex items-center justify-center mx-auto">
            <Film className="w-5 h-5" />
          </div>
          <h1 className="text-xl font-bold text-ink">
            {isVietnamese ? "Không tìm thấy bản ghi hình" : "Recording not found"}
          </h1>
          <p className="text-sm text-ink-soft">
            {isVietnamese
              ? "Tệp ghi hình này có thể đã bị xóa hoặc đường dẫn không hợp lệ."
              : "This recording may have been removed or the link is invalid."}
          </p>
          <Link href="/recordings" className="inline-block pt-2">
            <Button variant="accent" size="sm">
              {isVietnamese ? "Quay lại danh sách bản ghi" : "Back to recordings"}
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const base = getApiBaseUrl();
  const streamUrl = `${base}/recordings/${recording.id}/stream`;
  const downloadUrl = `${base}/recordings/${recording.id}/download`;
  const dateLabel = recording.createdAt
    ? new Date(recording.createdAt).toLocaleString("vi-VN")
    : "";

  return (
    <div className="px-4 md:px-8 py-6 max-w-5xl mx-auto space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/recordings"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-soft hover:text-ink transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{isVietnamese ? "Bản ghi hình" : "Recordings"}</span>
        </Link>

        <div className="flex items-center gap-2">
          <Button type="button" variant="outline" size="sm" onClick={handleCopyShare} className="gap-1.5 bg-paper">
            {copied ? <Check className="w-3.5 h-3.5 text-moss" /> : <Share2 className="w-3.5 h-3.5" />}
            <span>{isVietnamese ? "Chia sẻ" : "Share"}</span>
          </Button>
          <a href={downloadUrl} download={`meetspace-${recording.meetingId || recording.id}.webm`}>
            <Button type="button" variant="accent" size="sm" className="gap-1.5">
              <Download className="w-3.5 h-3.5" />
              <span>{isVietnamese ? "Tải về" : "Download"}</span>
            </Button>
          </a>
        </div>
      </div>

      <div className="studio-card rounded-2xl overflow-hidden">
        <div className="aspect-video w-full bg-[#1B1715] border-b border-line">
          {videoError ? (
            <div className="w-full h-full flex flex-col items-center justify-center gap-3 px-6 text-center">
              <Film className="w-7 h-7 text-paper" />
              <p className="text-sm text-paper">
                {isVietnamese
                  ? "Không thể phát bản ghi này. Bạn có thể tải tệp về để kiểm tra."
                  : "This recording could not be played. You can download the file to check it."}
              </p>
            </div>
          ) : (
            <video
              key={recording.id}
              src={streamUrl}
              controls
              playsInline
              preload="metadata"
              onError={() => setVideoError(true)}
              className="w-full h-full object-contain"
            />
          )}
        </div>
        <div className="p-6 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h1 className="text-xl font-bold text-ink">{recording.title}</h1>
            <span className="font-mono text-xs px-2.5 py-1 rounded-md bg-paper-deep border border-line text-ink-soft">
              {recording.duration} · {recording.fileSize}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs text-ink-soft">
            <span>
              {isVietnamese ? "Ghi bởi" : "Recorded by"}{" "}
              <strong className="text-ink font-medium">{recording.hostName}</strong>
            </span>
            {dateLabel && (
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5" />
                {dateLabel}
              </span>
            )}
            <span className="inline-flex items-center gap-1.5">
              <Eye className="w-3.5 h-3.5 text-accent" />
              {recording.views} {isVietnamese ? "lượt xem" : "views"}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
