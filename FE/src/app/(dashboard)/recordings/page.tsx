"use client";

import * as React from "react";
import {
  Play,
  Download,
  Trash2,
  HardDrive,
  Calendar,
  Search,
  Eye,
  Share2,
  Check,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
} from "@/components/ui/dialog";
import { allRecordings } from "@/data/mock-data";
import { Recording } from "@/types";
import { useLanguage } from "@/lib/i18n";

export default function RecordingsPage() {
  const { t, isVietnamese } = useLanguage();
  const [recordings, setRecordings] = React.useState<Recording[]>(allRecordings);
  const [search, setSearch] = React.useState("");
  const [selectedRecording, setSelectedRecording] = React.useState<Recording | null>(null);
  const [copiedId, setCopiedId] = React.useState<string | null>(null);

  const filtered = recordings.filter(
    (r) =>
      r.title.toLowerCase().includes(search.toLowerCase()) ||
      r.hostName.toLowerCase().includes(search.toLowerCase())
  );

  const handleDelete = (id: string) => {
    setRecordings((prev) => prev.filter((r) => r.id !== id));
    if (selectedRecording?.id === id) {
      setSelectedRecording(null);
    }
  };

  const handleShare = (rec: Recording) => {
    const url = typeof window !== "undefined"
      ? `${window.location.origin}/recordings/${rec.id}`
      : `https://meetspace.io/recordings/${rec.id}`;
    navigator.clipboard.writeText(url);
    setCopiedId(rec.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="px-4 md:px-8 py-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#263345] tracking-tight">
            {t.recordingsTitle}
          </h1>
          <p className="text-xs sm:text-sm text-[#7B8795] mt-1">
            {t.recordingsSubtitle}
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto text-xs text-[#7B8795] bg-white border border-[#E5E9EE] px-3 py-1.5 rounded-xl shadow-2xs">
          <HardDrive className="w-4 h-4 text-[#293B52]" />
          <span>{t.storageUsed} <strong>3.07 GB</strong> / 50 GB</span>
        </div>
      </div>

      {/* Search Bar */}
      <div className="bg-white rounded-2xl p-4 border border-[#E5E9EE] flex items-center justify-between gap-4 shadow-2xs">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#7B8795] absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.searchRecordingsPlaceholder}
            className="pl-9 bg-[#F5F6F4] border-transparent focus:border-[#293B52] focus:bg-white text-xs h-9"
          />
        </div>
        <Badge variant="secondary" className="text-xs">
          {recordings.length} {t.savedRecordingsCount}
        </Badge>
      </div>

      {/* Grid of Recordings */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map((rec) => (
          <div
            key={rec.id}
            className="bg-white rounded-2xl border border-[#E5E9EE] overflow-hidden hover:border-[#D3DFED] transition-all hover:shadow-xs group flex flex-col justify-between"
          >
            {/* Thumbnail with Play Hover */}
            <div
              onClick={() => setSelectedRecording(rec)}
              className="relative h-44 w-full bg-[#1B2737] overflow-hidden cursor-pointer"
            >
              <img
                src={rec.thumbnail}
                alt={rec.title}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 filter brightness-[0.85]"
              />
              <div className="absolute inset-0 bg-black/30 flex items-center justify-center group-hover:bg-black/40 transition-colors">
                <div className="w-12 h-12 rounded-full bg-white/90 text-[#293B52] flex items-center justify-center shadow-xl transform group-hover:scale-110 transition-transform">
                  <Play className="w-5 h-5 ml-0.5 fill-[#293B52]" />
                </div>
              </div>

              {/* Badges on Thumbnail */}
              <div className="absolute bottom-2.5 right-2.5 px-2 py-0.5 rounded-md bg-black/70 text-white text-[11px] font-mono">
                {rec.duration}
              </div>
              <div className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md bg-black/60 text-white text-[11px] font-mono">
                {rec.fileSize}
              </div>
            </div>

            {/* Info Body */}
            <div className="p-4 flex-1 flex flex-col justify-between">
              <div>
                <h3
                  onClick={() => setSelectedRecording(rec)}
                  className="text-sm font-bold text-[#263345] group-hover:text-[#293B52] transition-colors line-clamp-1 cursor-pointer"
                >
                  {rec.title}
                </h3>
                <p className="text-xs text-[#7B8795] mt-1">{t.recordedBy} {rec.hostName}</p>

                <div className="flex items-center gap-4 mt-3 text-xs text-[#7B8795]">
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-[#293B52]" />
                    {rec.date}
                  </span>
                  <span className="flex items-center gap-1">
                    <Eye className="w-3.5 h-3.5 text-[#293B52]" />
                    {rec.views} {t.viewsCount}
                  </span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="mt-4 pt-3.5 border-t border-[#E5E9EE] flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleShare(rec)}
                    title={t.shareRecording}
                    className="p-1.5 rounded-lg border border-[#E5E9EE] hover:bg-[#F5F6F4] text-[#7B8795] hover:text-[#263345] text-xs flex items-center gap-1"
                  >
                    {copiedId === rec.id ? (
                      <Check className="w-3.5 h-3.5 text-[#739B85]" />
                    ) : (
                      <Share2 className="w-3.5 h-3.5" />
                    )}
                    <span>{t.shareRecording}</span>
                  </button>

                  <a
                    href="#download"
                    onClick={(e) => {
                      e.preventDefault();
                      alert(isVietnamese ? "Đang tải tệp bản ghi hình MP4 (1080p)..." : "Downloading recording file (MP4 - 1080p)...");
                    }}
                    title={t.exportRecording}
                    className="p-1.5 rounded-lg border border-[#E5E9EE] hover:bg-[#F5F6F4] text-[#7B8795] hover:text-[#263345] text-xs flex items-center gap-1"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{t.exportRecording}</span>
                  </a>
                </div>

                <button
                  onClick={() => handleDelete(rec.id)}
                  title={t.deleteRecording}
                  className="p-1.5 rounded-lg text-[#7B8795] hover:text-[#D77F7F] hover:bg-[#FAEEEE] transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Video Player Modal */}
      <Dialog
        open={!!selectedRecording}
        onOpenChange={(open) => !open && setSelectedRecording(null)}
      >
        <DialogContent className="sm:max-w-3xl p-0 overflow-hidden bg-[#141E2B] border-white/10 text-white">
          <div className="relative aspect-video bg-black flex items-center justify-center">
            {selectedRecording && (
              <img
                src={selectedRecording.thumbnail}
                alt={selectedRecording.title}
                className="w-full h-full object-cover filter brightness-[0.7]"
              />
            )}
            <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
              <div className="w-16 h-16 rounded-full bg-[#293B52] text-white flex items-center justify-center shadow-2xl mb-3 border border-white/20">
                <Play className="w-7 h-7 ml-1 fill-white" />
              </div>
              <p className="text-sm font-semibold">{selectedRecording?.title}</p>
              <p className="text-xs text-white/60 mt-1 font-mono">
                {isVietnamese ? "Thời lượng:" : "Duration:"} {selectedRecording?.duration} • {isVietnamese ? "Mã hóa bảo mật" : "Encrypted Media Stream"}
              </p>
            </div>
          </div>

          <div className="p-4 bg-[#1B2737] flex items-center justify-between border-t border-white/10">
            <div>
              <h4 className="text-sm font-bold">{selectedRecording?.title}</h4>
              <p className="text-xs text-white/60">
                {t.recordedBy} {selectedRecording?.hostName} • {selectedRecording?.date}
              </p>
            </div>

            <Button
              size="sm"
              onClick={() => setSelectedRecording(null)}
              className="bg-white/10 hover:bg-white/20 text-white text-xs"
            >
              {t.closeReplay}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
