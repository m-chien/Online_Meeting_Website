"use client";

import * as React from "react";
import { useAutoAnimate } from "@formkit/auto-animate/react";
import {
  MessageSquare,
  Send,
  X,
  Paperclip,
  Download,
  FileText,
  Image as ImageIcon,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ChatMessage } from "@/types";
import { resolveAttachmentUrl } from "@/lib/api";
import { useLanguage } from "@/lib/i18n";

interface MeetingChatPanelProps {
  messages: ChatMessage[];
  onSendMessage: (content: string) => void;
  onUploadFile?: (file: File) => Promise<void>;
  onClose: () => void;
  stompConnected?: boolean;
}

const MAX_FILE_BYTES = 25 * 1024 * 1024;

export function MeetingChatPanel({
  messages,
  onSendMessage,
  onUploadFile,
  onClose,
  stompConnected = true,
}: MeetingChatPanelProps) {
  const [text, setText] = React.useState("");
  const [uploading, setUploading] = React.useState(false);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);
  const endRef = React.useRef<HTMLDivElement>(null);
  const [listRef] = useAutoAnimate<HTMLDivElement>({ duration: 180 });
  const { t, isVietnamese } = useLanguage();

  React.useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    onSendMessage(text.trim());
    setText("");
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !onUploadFile) return;

    if (file.size > MAX_FILE_BYTES) {
      toast.error(
        isVietnamese
          ? "Tệp vượt quá giới hạn 25MB."
          : "File size exceeds the 25MB limit."
      );
      return;
    }

    setUploading(true);
    try {
      await onUploadFile(file);
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : isVietnamese
          ? "Không thể tải tệp lên lúc này."
          : "Failed to upload file."
      );
    } finally {
      setUploading(false);
    }
  };

  return (
    <aside className="w-80 sm:w-96 bg-paper border-l border-line flex flex-col h-full text-ink shrink-0 z-20">
      <div className="p-4 border-b border-line flex items-center justify-between">
        <div className="flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-accent" />
          <h3 className="text-sm font-bold text-ink">{t.chatPanelTitle}</h3>
          <span className="inline-flex items-center gap-1.5 text-[11px] px-2 py-0.5 rounded-full bg-paper-deep border border-line text-ink-soft ml-1">
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                stompConnected ? "bg-moss" : "bg-ink-soft/40"
              }`}
            />
            {stompConnected ? (isVietnamese ? "Trực tiếp" : "Live") : "Offline"}
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng khung chat"
          className="p-1.5 rounded-lg text-ink-soft hover:text-ink hover:bg-paper-deep transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div ref={listRef} className="flex-1 overflow-y-auto p-4 space-y-3.5 text-xs">
        {messages.length === 0 && (
          <div className="py-12 text-center text-ink-soft space-y-1">
            <p className="font-semibold text-ink">
              {isVietnamese ? "Chưa có tin nhắn nào" : "No messages yet"}
            </p>
            <p className="text-[11px]">
              {isVietnamese
                ? "Gửi tin nhắn hoặc đính kèm ảnh, PDF, slide cho cả phòng."
                : "Send a message or attach images, PDFs, or slides."}
            </p>
          </div>
        )}

        {messages.map((msg) => {
          const isOwn = msg.isCurrentUser;
          const att = msg.attachment;
          const previewUrl = att?.url ? resolveAttachmentUrl(att.url, false) : "";
          const downloadUrl = att?.url ? resolveAttachmentUrl(att.url, true) : "";
          const isImageAtt = Boolean(
            att && (att.isImage || att.type?.startsWith("image/"))
          );

          return (
            <div
              key={msg.id}
              className={`flex flex-col ${isOwn ? "items-end" : "items-start"}`}
            >
              <div className="flex items-center gap-1.5 mb-1 text-[11px] text-ink-soft">
                <span className="font-semibold text-ink">
                  {isOwn ? t.youBadge : msg.senderName}
                </span>
                <span className="font-mono text-[10px]">{msg.timestamp}</span>
              </div>

              <div
                className={`px-3 py-2 rounded-2xl max-w-[88%] leading-relaxed ${
                  isOwn
                    ? "studio-btn-primary text-accent-ink"
                    : "bg-paper-deep text-ink border border-line"
                }`}
              >
                {(!att || msg.content !== att.name) && (
                  <p className="whitespace-pre-wrap break-words">{msg.content}</p>
                )}

                {att && (
                  <div className={msg.content !== att.name ? "mt-2 space-y-2" : "space-y-2"}>
                    {isImageAtt && previewUrl && (
                      <a
                        href={previewUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block rounded-xl overflow-hidden border border-black/10"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={previewUrl}
                          alt={att.name}
                          className="max-h-44 w-full object-cover hover:opacity-95 transition-opacity"
                        />
                      </a>
                    )}

                    <div
                      className={`p-2 rounded-xl border flex items-center justify-between gap-2.5 ${
                        isOwn
                          ? "bg-black/15 border-white/20 text-accent-ink"
                          : "bg-paper border-line text-ink"
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        {isImageAtt ? (
                          <ImageIcon className="w-4 h-4 shrink-0" />
                        ) : (
                          <FileText className="w-4 h-4 shrink-0 text-coral" />
                        )}
                        <div className="min-w-0">
                          <div className="font-medium text-[11px] truncate">{att.name}</div>
                          <div className="text-[10px] opacity-75">{att.size}</div>
                        </div>
                      </div>
                      {downloadUrl && (
                        <a
                          href={downloadUrl}
                          download={att.name}
                          title={isVietnamese ? "Tải tệp xuống" : "Download file"}
                          className="p-1.5 rounded-lg hover:bg-black/10 shrink-0 transition-colors"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })}
        <div ref={endRef} />
      </div>

      <form
        onSubmit={handleSubmit}
        className="p-3 border-t border-line bg-paper flex items-center gap-2"
      >
        {onUploadFile && (
          <>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,.pdf,.ppt,.pptx,.doc,.docx,.xls,.xlsx,.csv,.txt,.zip"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              title={
                isVietnamese
                  ? "Đính kèm tệp (Ảnh, PDF, Slide tối đa 25MB)"
                  : "Attach file (Image, PDF, Slide up to 25MB)"
              }
              className="p-2 rounded-xl text-ink-soft hover:text-accent hover:bg-paper-deep transition-colors cursor-pointer shrink-0 disabled:opacity-50"
            >
              {uploading ? (
                <Loader2 className="w-4 h-4 animate-spin text-accent" />
              ) : (
                <Paperclip className="w-4 h-4" />
              )}
            </button>
          </>
        )}

        <Input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={t.sendChatPlaceholder}
          className="h-9 text-xs"
        />
        <Button
          type="submit"
          size="icon"
          variant="accent"
          className="h-9 w-9 shrink-0"
          title={t.sendBtn}
        >
          <Send className="w-4 h-4" />
        </Button>
      </form>
    </aside>
  );
}
