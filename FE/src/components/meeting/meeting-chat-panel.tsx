"use client";

import * as React from "react";
import { useAutoAnimate } from "@formkit/auto-animate/react";
import { MessageSquare, Send, X, FileCode } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ChatMessage } from "@/types";
import { useLanguage } from "@/lib/i18n";

interface MeetingChatPanelProps {
  messages: ChatMessage[];
  onSendMessage: (content: string) => void;
  onClose: () => void;
  stompConnected?: boolean;
}

export function MeetingChatPanel({
  messages,
  onSendMessage,
  onClose,
  stompConnected = true,
}: MeetingChatPanelProps) {
  const [text, setText] = React.useState("");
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

  return (
    <aside className="w-80 sm:w-96 bg-room-soft border-l border-paper/15 flex flex-col h-full text-paper shrink-0 z-20">
      <div className="p-4 border-b border-paper/15 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-accent" strokeWidth={1.5} />
          <h3 className="text-sm font-semibold">{t.chatPanelTitle}</h3>
          <span className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-sm bg-room border border-paper/15 text-paper/80 ml-1">
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                stompConnected ? "bg-moss" : "bg-paper/40"
              }`}
            />
            {stompConnected ? (isVietnamese ? "Trực tiếp" : "Live") : "Offline"}
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng khung chat"
          className="editorial-focus p-1.5 rounded-sm text-paper/65 hover:text-paper hover:bg-room transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" strokeWidth={1.5} />
        </button>
      </div>

      <div ref={listRef} className="flex-1 overflow-y-auto p-4 space-y-3.5 text-xs">
        {messages.map((msg) => {
          const isOwn = msg.isCurrentUser;

          return (
            <div
              key={msg.id}
              className={`flex flex-col ${isOwn ? "items-end" : "items-start"}`}
            >
              <div className="flex items-center gap-1.5 mb-1 font-mono text-[10px] text-paper/55">
                <span className="font-medium text-paper/85">
                  {isOwn ? t.youBadge : msg.senderName}
                </span>
                <span>· {msg.timestamp}</span>
              </div>

              <div
                className={`p-3 rounded-sm max-w-[85%] leading-relaxed border ${
                  isOwn
                    ? "bg-accent text-accent-ink border-ink"
                    : "bg-room text-paper border-paper/15"
                }`}
              >
                <p className="whitespace-pre-wrap break-words">{msg.content}</p>
                {msg.attachment && (
                  <div className="mt-2 p-2 rounded-sm bg-room/60 border border-paper/15 flex items-center gap-2">
                    <FileCode className="w-4 h-4 text-paper/75" strokeWidth={1.5} />
                    <div>
                      <div className="font-medium text-[11px] truncate">
                        {msg.attachment.name}
                      </div>
                      <div className="text-[10px] opacity-75">{msg.attachment.size}</div>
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
        className="p-3 border-t border-paper/15 bg-room flex items-center gap-2"
      >
        <Input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={t.sendChatPlaceholder}
          className="h-9 text-xs bg-room-soft border-paper/20 text-paper placeholder:text-paper/45 focus-visible:border-accent"
        />
        <Button
          type="submit"
          size="sm"
          variant="accent"
          className="h-9 w-9 p-0 shrink-0"
          title={t.sendBtn}
        >
          <Send className="w-4 h-4" strokeWidth={1.5} />
        </Button>
      </form>
    </aside>
  );
}
