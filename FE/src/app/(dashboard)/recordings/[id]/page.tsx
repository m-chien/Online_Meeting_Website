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

  React.useEffect(() => {
    if (!id) return;
    let active = true;
    recordingsApi
      .getRecording(id)
      .then((res) => {
        if (!active) return;
        setRecording(res);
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
    toast.success(isVietnamese ? "Đã chép liên kết bản ghi." : "Recording link copied.");
    window.setTimeout(() => setCopied(false), 2000);
  };

  if (loading) {
    return (
      <div className="px-4 md:px-8 py-12 max-w-5xl mx-auto font-mono text-xs text-ink-soft">
        {isVietnamese ? "Đang tải bản ghi..." : "Loading recording..."}
      </div>
    );
  }

  if (notFound || !recording) {
    return (
      <div className="px-4 md:px-8 py-12 max-w-3xl mx-auto">
        <div className="bg-paper border border-ink rounded-sm shadow-hard p-8 space-y-4 text-center">
          <Film className="w-8 h-8 text-accent mx-auto" strokeWidth={1.5} />
          <h1 className="font-editorial text-2xl font-medium text-ink">
            {isVietnamese ? "Không tìm thấy bản ghi hình" : "Recording not found"}
          </h1>
          <p className="text-xs text-ink-soft">
            {isVietnamese
              ? "Tệp ghi hình này có thể đã bị xóa hoặc đường dẫn không hợp lệ."
              : "This recording may have been removed or the link is invalid."}
          </p>
          <Link href="/recordings" className="inline-block pt-2">
            <Button variant="accent" size="sm" className="text-xs">
              {isVietnamese ? "Quay lại Kho bản ghi" : "Back to Recordings"}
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
    <div className="px-4 md:px-8 py-7 max-w-5xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/recordings"
          className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-wider text-ink-soft hover:text-ink"
        >
          <ArrowLeft className="w-4 h-4" strokeWidth={1.5} />
          <span>{isVietnamese ? "Kho bản ghi" : "Recordings"}</span>
        </Link>

        <div className="flex items-center gap-2">
          <Button type="button" variant="outline" size="sm" onClick={handleCopyShare} className="text-xs gap-1.5">
            {copied ? <Check className="w-3.5 h-3.5 text-moss" strokeWidth={1.5} /> : <Share2 className="w-3.5 h-3.5" strokeWidth={1.5} />}
            <span>{isVietnamese ? "Chia sẻ" : "Share"}</span>
          </Button>
          <a href={downloadUrl} download={`meetspace-${recording.meetingId || recording.id}.webm`}>
            <Button type="button" variant="accent" size="sm" className="text-xs gap-1.5">
              <Download className="w-3.5 h-3.5" strokeWidth={1.5} />
              <span>{isVietnamese ? "Tải về" : "Download"}</span>
            </Button>
          </a>
        </div>
      </div>

      <div className="bg-paper border border-ink rounded-sm shadow-hard overflow-hidden">
        <div className="aspect-video w-full bg-black border-b border-ink">
          <video src={streamUrl} controls playsInline autoPlay className="w-full h-full object-contain" />
        </div>
        <div className="p-6 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h1 className="font-editorial text-2xl font-medium text-ink">{recording.title}</h1>
            <span className="font-mono text-xs px-2 py-0.5 rounded-sm bg-paper-deep border border-line text-ink">
              {recording.duration} · {recording.fileSize}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-4 font-mono text-xs text-ink-soft">
            <span>
              {isVietnamese ? "Ghi bởi" : "Recorded by"} {recording.hostName}
            </span>
            {dateLabel && (
              <span className="flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" strokeWidth={1.5} />
                {dateLabel}
              </span>
            )}
            <span className="flex items-center gap-1">
              <Eye className="w-3.5 h-3.5 text-accent" strokeWidth={1.5} />
              {recording.views} {isVietnamese ? "lượt xem" : "views"}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
