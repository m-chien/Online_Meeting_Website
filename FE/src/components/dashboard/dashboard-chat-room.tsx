"use client";

import * as React from "react";
import {
  Send,
  Paperclip,
  FileCode,
  ChevronRight,
  MessageSquare,
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ChatMessage } from "@/types";
import { getInitials } from "@/lib/utils";
import { useLanguage } from "@/lib/i18n";
import { chatApi, authApi, ApiChatMessage } from "@/lib/api";

interface DashboardChatRoomProps {
  meetingId?: string;
}

export function DashboardChatRoom({ meetingId }: DashboardChatRoomProps) {
  const [messages, setMessages] = React.useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = React.useState("");
  const [currentUserName, setCurrentUserName] = React.useState("Bạn");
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
          const mapped: ChatMessage[] = history.content.map((m: ApiChatMessage) => ({
            id: m.id,
            senderId: m.sender?.participantId || "sender",
            senderName: m.sender?.displayName || "Thành viên",
            senderAvatar: m.sender?.avatarUrl,
            content: m.content,
            timestamp: m.sentAt
              ? new Date(m.sentAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
              : "",
            isCurrentUser: m.sender?.displayName === currentUserName,
          }));
          setMessages(mapped);
        } else {
          setMessages([]);
        }
      })
      .catch(() => setMessages([]));
  }, [meetingId, currentUserName]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  React.useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim()) return;

    const newMsg: ChatMessage = {
      id: `msg-${Date.now()}`,
      senderId: "current-user",
      senderName: currentUserName,
      content: inputValue.trim(),
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      isCurrentUser: true,
    };

    setMessages((prev) => [...prev, newMsg]);
    setInputValue("");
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
        } else {
          return {
            ...msg,
            reactions: [...currentReactions, { type: emoji, count: 1, userReacted: true }],
          };
        }
      })
    );
  };

  return (
    <div className="bg-paper border border-ink rounded-sm shadow-hard flex flex-col h-[515px] overflow-hidden">
      {/* Header */}
      <div className="px-5 py-4 border-b border-line flex items-center justify-between bg-paper-deep/55 shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-sm bg-paper border border-ink text-accent">
            <MessageSquare className="w-4 h-4" strokeWidth={1.5} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-editorial text-base font-medium text-ink">{t.liveChatTitle}</h3>
              <span className="w-2 h-2 rounded-full bg-moss" />
            </div>
            <p className="font-mono text-[10px] uppercase tracking-wider text-ink-soft mt-0.5">
              {isVietnamese ? "Đồng bộ trực tiếp với phòng họp" : "Syncing with active room"}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {}}
          className="font-mono text-[11px] uppercase tracking-wider text-accent hover:text-ink flex items-center gap-0.5 cursor-pointer"
        >
          <span>{isVietnamese ? "Xem tất cả" : "View all"}</span>
          <ChevronRight className="w-3.5 h-3.5" strokeWidth={1.5} />
        </button>
      </div>

      {/* Messages Stream */}
      <div className="flex-1 p-4 overflow-y-auto space-y-4 text-xs bg-paper">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center text-ink-soft px-4">
            <p className="text-xs font-medium text-ink">
              {isVietnamese ? "Chưa có tin nhắn nào" : "No messages yet"}
            </p>
            <p className="text-[11px] mt-1">
              {isVietnamese
                ? "Tin nhắn trong phòng họp sẽ hiển thị trực tiếp tại đây."
                : "Meeting messages will appear live here."}
            </p>
          </div>
        ) : (
          messages.map((msg) => {
            const isOwn = msg.isCurrentUser;

            return (
              <div
                key={msg.id}
                className={`flex gap-2.5 ${isOwn ? "flex-row-reverse" : "flex-row"}`}
              >
                {!isOwn && (
                  <Avatar className="w-7 h-7 mt-0.5 shrink-0 border border-ink/40">
                    {msg.senderAvatar ? <AvatarImage src={msg.senderAvatar} alt={msg.senderName} /> : null}
                    <AvatarFallback className="text-[10px] font-mono bg-paper-deep text-ink font-medium">
                      {getInitials(msg.senderName)}
                    </AvatarFallback>
                  </Avatar>
                )}

                <div className={`max-w-[82%] flex flex-col ${isOwn ? "items-end" : "items-start"}`}>
                  <div className="flex items-center gap-1.5 mb-1 px-1 font-mono text-[10px] text-ink-soft">
                    <span className="font-medium text-ink">
                      {isOwn ? (isVietnamese ? "Bạn" : "You") : msg.senderName}
                    </span>
                    {msg.timestamp && <span>· {msg.timestamp}</span>}
                  </div>

                  <div
                    className={`p-3 rounded-sm leading-relaxed text-xs border ${
                      isOwn
                        ? "bg-accent text-accent-ink border-ink"
                        : "bg-paper-deep/65 text-ink border-line"
                    }`}
                  >
                    <p className="whitespace-pre-wrap">{msg.content}</p>

                    {msg.attachment && (
                      <div
                        className={`mt-2 p-2.5 rounded-sm flex items-center gap-2 border ${
                          isOwn
                            ? "bg-room/20 border-accent-ink/30 text-accent-ink"
                            : "bg-paper border-line text-ink"
                        }`}
                      >
                        <FileCode className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                        <div className="min-w-0 flex-1">
                          <p className="text-[11px] font-medium truncate">{msg.attachment.name}</p>
                          <p className="text-[10px] opacity-75">{msg.attachment.size}</p>
                        </div>
                      </div>
                    )}
                  </div>

                  {msg.reactions && msg.reactions.length > 0 && (
                    <div className="flex items-center gap-1 mt-1.5">
                      {msg.reactions.map((r, i) => (
                        <button
                          type="button"
                          key={i}
                          onClick={() => handleReaction(msg.id, r.type)}
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-sm font-mono text-[10px] border transition-colors cursor-pointer ${
                            r.userReacted
                              ? "bg-accent/15 border-accent text-accent font-medium"
                              : "bg-paper border-line text-ink-soft hover:border-ink"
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

      {/* Input Form */}
      <form
        onSubmit={handleSendMessage}
        className="p-3 border-t border-line bg-paper-deep/40 flex items-center gap-2 shrink-0"
      >
        <button
          type="button"
          title={isVietnamese ? "Đính kèm tệp" : "Attach file"}
          className="p-2 text-ink-soft hover:text-accent hover:bg-paper-deep rounded-sm transition-colors cursor-pointer"
        >
          <Paperclip className="w-4 h-4" strokeWidth={1.5} />
        </button>

        <Input
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          placeholder={t.typeMessagePlaceholder}
          className="h-9 text-xs bg-paper border-line focus-visible:border-ink"
        />

        <Button
          type="submit"
          size="sm"
          variant="accent"
          className="h-9 w-9 p-0 shrink-0"
        >
          <Send className="w-4 h-4" />
        </Button>
      </form>
    </div>
  );
}
