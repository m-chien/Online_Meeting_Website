"use client";

import * as React from "react";
import {
  Send,
  Paperclip,
  FileText,
  Image as ImageIcon,
  MessageSquare,
  Download,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ChatMessage } from "@/types";
import { getInitials } from "@/lib/utils";
import { useLanguage } from "@/lib/i18n";
import { chatApi, authApi, ApiChatMessage, resolveAttachmentUrl } from "@/lib/api";

interface DashboardChatRoomProps {
  meetingId?: string;
}

const MAX_FILE_BYTES = 25 * 1024 * 1024;

function mapApiMessage(m: ApiChatMessage, currentUserName: string): ChatMessage {
  return {
    id: m.id,
    senderId: m.sender?.participantId || "sender",
    senderName: m.sender?.displayName || "Thành viên",
    senderAvatar: m.sender?.avatarUrl,
    content: m.content,
    timestamp: m.sentAt
      ? new Date(m.sentAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
      : "",
    isCurrentUser: m.sender?.displayName === currentUserName,
    attachment: m.attachment
      ? {
          id: m.attachment.id,
          name: m.attachment.name,
          size: m.attachment.size,
          type: m.attachment.contentType,
          url: m.attachment.url,
          isImage: m.attachment.image,
        }
      : undefined,
  };
}

export function DashboardChatRoom({ meetingId }: DashboardChatRoomProps) {
  const [messages, setMessages] = React.useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = React.useState("");
  const [uploading, setUploading] = React.useState(false);
  const [currentUserName, setCurrentUserName] = React.useState("Bạn");
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);
  const messagesEndRef = React.useRef<HTMLDivElement>(null);
  const { t, isVietnamese } = useLanguage();

  React.useEffect(() => {
    authApi
      .getMe()
      .then((user) => {
        if (user?.fullName) setCurrentUserName(user.fullName);
      })
      .catch(() => {});
  }, []);

  React.useEffect(() => {
    if (!meetingId) return;

    chatApi
      .getMessages(meetingId)
      .then((history) => {
        if (history?.content && history.content.length > 0) {
          setMessages(
            history.content.map((m: ApiChatMessage) => mapApiMessage(m, currentUserName))
          );
        } else {
          setMessages([]);
        }
      })
      .catch(() => setMessages([]));
  }, [meetingId, currentUserName]);

  React.useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    const content = inputValue.trim();
    if (!content) return;

    setInputValue("");

    if (meetingId) {
      try {
        const saved = await chatApi.sendMessage(meetingId, "", content);
        const mapped = mapApiMessage(saved, currentUserName);
        mapped.isCurrentUser = true;
        setMessages((prev) => (prev.some((x) => x.id === mapped.id) ? prev : [...prev, mapped]));
        return;
      } catch {
        // Fallback optimistic local message if backend offline
      }
    }

    const newMsg: ChatMessage = {
      id: `msg-${Date.now()}`,
      senderId: "current-user",
      senderName: currentUserName,
      content,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      isCurrentUser: true,
    };
    setMessages((prev) => [...prev, newMsg]);
  };

  const handleAttachFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (!meetingId) {
      toast.error(
        isVietnamese
          ? "Chưa có phòng họp đang mở để gửi tệp đính kèm."
          : "No active meeting room selected for file sharing."
      );
      return;
    }

    if (file.size > MAX_FILE_BYTES) {
      toast.error(
        isVietnamese ? "Tệp vượt quá giới hạn 25MB." : "File exceeds the 25MB limit."
      );
      return;
    }

    setUploading(true);
    try {
      const saved = await chatApi.uploadAttachment(meetingId, file, {
        senderName: currentUserName,
      });
      const mapped = mapApiMessage(saved, currentUserName);
      mapped.isCurrentUser = true;
      setMessages((prev) => (prev.some((x) => x.id === mapped.id) ? prev : [...prev, mapped]));
      toast.success(
        isVietnamese ? `Đã gửi tệp "${file.name}"` : `Shared "${file.name}"`
      );
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : isVietnamese
          ? "Không thể tải tệp lên phòng họp."
          : "Could not upload attachment."
      );
    } finally {
      setUploading(false);
    }
  };

  const handleReaction = (messageId: string, emoji: string) => {
    setMessages((prev) =>
      prev.map((msg) => {
        if (msg.id !== messageId) return msg;
        const currentReactions = msg.reactions || [];
        const existing = currentReactions.find((r) => r.type === emoji);
        if (existing) {
          return {
            ...msg,
            reactions: currentReactions.map((r) =>
              r.type === emoji ? { ...r, count: r.count + 1, userReacted: true } : r
            ),
          };
        }
        return {
          ...msg,
          reactions: [...currentReactions, { type: emoji, count: 1, userReacted: true }],
        };
      })
    );
  };

  return (
    <div className="studio-card rounded-2xl flex flex-col h-[500px] overflow-hidden">
      {/* Header */}
      <div className="px-4 py-3.5 border-b border-line flex items-center justify-between shrink-0 bg-paper-deep/35">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-accent-soft text-accent border border-accent/20 flex items-center justify-center">
            <MessageSquare className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <h3 className="text-sm font-bold text-ink">{t.liveChatTitle}</h3>
              <span className="w-2 h-2 rounded-full bg-moss tally-ready" />
            </div>
            <p className="text-[11px] text-ink-soft">
              {isVietnamese ? "Tin nhắn & tệp từ phòng đang mở" : "Messages & files from active room"}
            </p>
          </div>
        </div>
      </div>

      {/* Messages Stream */}
      <div className="flex-1 p-4 overflow-y-auto space-y-3.5 text-xs">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center text-ink-soft px-4">
            <p className="text-xs font-semibold text-ink">
              {isVietnamese ? "Chưa có tin nhắn nào" : "No messages yet"}
            </p>
            <p className="text-xs text-ink-soft mt-1">
              {isVietnamese
                ? "Tin nhắn và tệp đính kèm trong phòng họp sẽ hiển thị trực tiếp tại đây."
                : "Meeting messages and shared files will appear live here."}
            </p>
          </div>
        ) : (
          messages.map((msg) => {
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
                className={`flex gap-2.5 ${isOwn ? "flex-row-reverse" : "flex-row"}`}
              >
                {!isOwn && (
                  <Avatar className="w-7 h-7 mt-0.5 shrink-0 border border-line">
                    {msg.senderAvatar ? <AvatarImage src={msg.senderAvatar} alt={msg.senderName} /> : null}
                    <AvatarFallback className="text-[10px] bg-accent-soft text-accent font-bold">
                      {getInitials(msg.senderName)}
                    </AvatarFallback>
                  </Avatar>
                )}

                <div className={`max-w-[82%] flex flex-col ${isOwn ? "items-end" : "items-start"}`}>
                  <div className="flex items-center gap-1.5 mb-1 px-1 text-[11px] text-ink-soft">
                    <span className="font-semibold text-ink">
                      {isOwn ? (isVietnamese ? "Bạn" : "You") : msg.senderName}
                    </span>
                    {msg.timestamp && <span className="font-mono text-[10px]">{msg.timestamp}</span>}
                  </div>

                  <div
                    className={`px-3.5 py-2 rounded-2xl leading-relaxed text-xs ${
                      isOwn
                        ? "studio-btn-primary text-accent-ink"
                        : "bg-paper-deep text-ink border border-line"
                    }`}
                  >
                    {(!att || msg.content !== att.name) && (
                      <p className="whitespace-pre-wrap">{msg.content}</p>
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
                              className="max-h-40 w-full object-cover"
                            />
                          </a>
                        )}

                        <div
                          className={`p-2 rounded-xl flex items-center justify-between gap-2 border ${
                            isOwn
                              ? "bg-black/15 border-white/20 text-accent-ink"
                              : "bg-paper border-line text-ink"
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            {isImageAtt ? (
                              <ImageIcon className="w-4 h-4 shrink-0" />
                            ) : (
                              <FileText className="w-4 h-4 shrink-0" />
                            )}
                            <div className="min-w-0 flex-1">
                              <p className="text-[11px] font-medium truncate">{att.name}</p>
                              <p className="text-[10px] opacity-75">{att.size}</p>
                            </div>
                          </div>
                          {downloadUrl && (
                            <a
                              href={downloadUrl}
                              download={att.name}
                              title={isVietnamese ? "Tải xuống" : "Download"}
                              className="p-1.5 rounded-lg hover:bg-black/10 shrink-0 transition-colors"
                            >
                              <Download className="w-3.5 h-3.5" />
                            </a>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {msg.reactions && msg.reactions.length > 0 && (
                    <div className="flex items-center gap-1 mt-1">
                      {msg.reactions.map((r, i) => (
                        <button
                          type="button"
                          key={i}
                          onClick={() => handleReaction(msg.id, r.type)}
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] border transition-colors cursor-pointer ${
                            r.userReacted
                              ? "bg-accent/12 border-accent/30 text-accent font-semibold"
                              : "bg-paper border-line text-ink-soft hover:bg-paper-deep"
                          }`}
                        >
                          <span>{r.type}</span>
                          <span>{r.count}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Form with Real File Attachment */}
      <form
        onSubmit={handleSendMessage}
        className="p-3 border-t border-line bg-paper flex items-center gap-2 shrink-0"
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*,.pdf,.ppt,.pptx,.doc,.docx,.xls,.xlsx,.csv,.txt,.zip"
          onChange={handleAttachFile}
          className="hidden"
        />
        <button
          type="button"
          disabled={uploading || !meetingId}
          onClick={() => fileInputRef.current?.click()}
          title={
            meetingId
              ? isVietnamese
                ? "Đính kèm tệp (Ảnh, PDF, Slide tối đa 25MB)"
                : "Attach file (Image, PDF, Slide up to 25MB)"
              : isVietnamese
              ? "Mở một phòng họp để đính kèm tệp"
              : "Open a meeting room to attach files"
          }
          className="p-2 text-ink-soft hover:text-accent hover:bg-paper-deep rounded-xl transition-colors cursor-pointer disabled:opacity-45"
        >
          {uploading ? (
            <Loader2 className="w-4 h-4 animate-spin text-accent" />
          ) : (
            <Paperclip className="w-4 h-4" />
          )}
        </button>

        <Input
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          placeholder={t.typeMessagePlaceholder}
          className="h-9 text-xs"
        />

        <Button type="submit" size="icon" variant="accent" className="h-9 w-9 shrink-0">
          <Send className="w-4 h-4" />
        </Button>
      </form>
    </div>
  );
}
