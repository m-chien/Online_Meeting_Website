"use client";

import * as React from "react";
import {
  Send,
  Paperclip,
  FileCode,
  ChevronRight,
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { initialChatMessages, currentUser } from "@/data/mock-data";
import { ChatMessage } from "@/types";
import { getInitials } from "@/lib/utils";
import { useLanguage } from "@/lib/i18n";
import { chatApi, ApiChatMessage } from "@/lib/api";

export function DashboardChatRoom() {
  const [messages, setMessages] = React.useState<ChatMessage[]>(initialChatMessages);
  const [inputValue, setInputValue] = React.useState("");
  const messagesEndRef = React.useRef<HTMLDivElement>(null);
  const { t, isVietnamese } = useLanguage();

  // Load chat messages from MongoDB
  React.useEffect(() => {
    chatApi
      .getMessages("msp-sprint-sync")
      .then((history) => {
        if (history?.content && history.content.length > 0) {
          const mapped: ChatMessage[] = history.content.map((m: ApiChatMessage) => ({
            id: m.id,
            senderId: m.sender?.participantId || "sender",
            senderName: m.sender?.displayName || "Participant",
            senderAvatar: m.sender?.avatarUrl || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
            content: m.content,
            timestamp: m.sentAt
              ? new Date(m.sentAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
              : "10:00 AM",
            isCurrentUser: m.sender?.displayName === currentUser.name,
          }));
          setMessages(mapped);
        }
      })
      .catch(() => {});
  }, []);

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
      senderId: currentUser.id,
      senderName: currentUser.name,
      senderAvatar: currentUser.avatar,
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
    <div className="bg-white rounded-2xl border border-[#E5E9EE] shadow-2xs flex flex-col h-[510px] overflow-hidden">
      {/* Header */}
      <div className="px-4 py-3.5 border-b border-[#E5E9EE] flex items-center justify-between bg-white shrink-0">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-bold text-[#263345]">{t.liveChatTitle}</h3>
            <span className="w-2 h-2 rounded-full bg-[#739B85] animate-pulse" />
          </div>
          <p className="text-[11px] text-[#7B8795]">
            {isVietnamese ? "Đồng bộ trực tiếp với MongoDB" : "Syncing with active meeting room"}
          </p>
        </div>
        <button
          onClick={() => {}}
          className="text-xs font-semibold text-[#293B52] hover:text-[#1B2737] flex items-center gap-0.5"
        >
          <span>{isVietnamese ? "Xem tất cả" : "View all"}</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Messages Stream */}
      <div className="flex-1 p-3.5 overflow-y-auto space-y-3.5 text-xs">
        {messages.map((msg) => {
          const isOwn = msg.isCurrentUser;

          return (
            <div
              key={msg.id}
              className={`flex gap-2.5 ${isOwn ? "flex-row-reverse" : "flex-row"}`}
            >
              {!isOwn && (
                <Avatar className="w-7 h-7 mt-0.5 shrink-0">
                  <AvatarImage src={msg.senderAvatar} />
                  <AvatarFallback className="text-[10px] bg-[#E8EEF5] text-[#293B52]">
                    {getInitials(msg.senderName)}
                  </AvatarFallback>
                </Avatar>
              )}

              <div className={`max-w-[82%] flex flex-col ${isOwn ? "items-end" : "items-start"}`}>
                <div className="flex items-center gap-1.5 mb-1 px-1 text-[11px] text-[#7B8795]">
                  <span className="font-semibold text-[#263345]">{isOwn ? "You" : msg.senderName}</span>
                  <span className="text-[10px]">• {msg.timestamp}</span>
                </div>

                {/* Message Bubble */}
                <div
                  className={`p-3 rounded-2xl leading-relaxed text-xs ${
                    isOwn
                      ? "bg-[#293B52] text-white rounded-tr-xs"
                      : "bg-[#EDF1F5] text-[#263345] rounded-tl-xs"
                  }`}
                >
                  <p className="whitespace-pre-wrap">{msg.content}</p>

                  {/* Attachment if present */}
                  {msg.attachment && (
                    <div
                      className={`mt-2 p-2 rounded-xl flex items-center gap-2 border ${
                        isOwn
                          ? "bg-white/10 border-white/20 text-white"
                          : "bg-white border-[#E5E9EE] text-[#263345]"
                      }`}
                    >
                      <div className="p-1 rounded-md bg-[#D4A477]/20 text-[#D4A477]">
                        <FileCode className="w-4 h-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] font-semibold truncate">{msg.attachment.name}</p>
                        <p className="text-[10px] opacity-75">{msg.attachment.size}</p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Reactions */}
                {msg.reactions && msg.reactions.length > 0 && (
                  <div className="flex items-center gap-1 mt-1.5">
                    {msg.reactions.map((r, i) => (
                      <button
                        key={i}
                        onClick={() => handleReaction(msg.id, r.type)}
                        className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] border transition-all ${
                          r.userReacted
                            ? "bg-[#E8EEF5] border-[#293B52]/30 text-[#293B52] font-semibold"
                            : "bg-white border-[#E5E9EE] text-[#7B8795] hover:bg-[#F5F6F4]"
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
        })}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Form */}
      <form
        onSubmit={handleSendMessage}
        className="p-3 border-t border-[#E5E9EE] bg-white flex items-center gap-2 shrink-0"
      >
        <button
          type="button"
          title="Attach file"
          className="p-2 text-[#7B8795] hover:text-[#263345] hover:bg-[#EDF1F5] rounded-lg transition-colors"
        >
          <Paperclip className="w-4 h-4" />
        </button>

        <Input
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          placeholder={t.typeMessagePlaceholder}
          className="h-9 text-xs bg-[#EDF1F5] border-transparent focus:border-[#293B52] focus:bg-white rounded-xl"
        />

        <Button
          type="submit"
          size="sm"
          className="h-9 w-9 p-0 rounded-xl bg-[#293B52] text-white hover:bg-[#1E2D3E] shrink-0"
        >
          <Send className="w-4 h-4" />
        </Button>
      </form>
    </div>
  );
}

