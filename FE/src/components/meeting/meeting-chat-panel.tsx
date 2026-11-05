"use client";

import * as React from "react";
import {
  MessageSquare,
  Send,
  X,
  FileCode,
  Wifi,
} from "lucide-react";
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
    <div className="w-80 sm:w-96 bg-[#1E2D3E] border-l border-white/10 flex flex-col h-full text-white shrink-0 z-20">
      {/* Header */}
      <div className="p-4 border-b border-white/10 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-[#739B85]" />
          <h3 className="text-sm font-bold">{t.chatPanelTitle}</h3>
          {stompConnected ? (
            <span className="flex items-center gap-1 text-[10px] text-[#739B85] bg-[#739B85]/20 px-2 py-0.5 rounded-full font-medium ml-1">
              <span className="w-1.5 h-1.5 rounded-full bg-[#739B85] animate-pulse" />
              WS Live
            </span>
          ) : (
            <span className="text-[10px] text-white/50 bg-white/10 px-2 py-0.5 rounded-full ml-1">
              Offline
            </span>
          )}
        </div>
        <button
          onClick={onClose}
          className="p-1 rounded-lg text-white/60 hover:text-white hover:bg-white/10"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3.5 text-xs">
        {messages.map((msg) => {
          const isOwn = msg.isCurrentUser;

          return (
            <div
              key={msg.id}
              className={`flex flex-col ${isOwn ? "items-end" : "items-start"}`}
            >
              <div className="flex items-center gap-1.5 mb-1 text-[10px] text-white/60">
                <span className="font-semibold text-white/90">
                  {isOwn ? t.youBadge : msg.senderName}
                </span>
                <span>• {msg.timestamp}</span>
              </div>

              <div
                className={`p-3 rounded-2xl max-w-[85%] leading-relaxed ${
                  isOwn
                    ? "bg-[#293B52] text-white rounded-tr-xs border border-white/15 shadow-sm"
                    : "bg-white/10 text-white rounded-tl-xs"
                }`}
              >
                <p className="whitespace-pre-wrap break-words">{msg.content}</p>
                {msg.attachment && (
                  <div className="mt-2 p-2 rounded-lg bg-black/30 border border-white/10 flex items-center gap-2">
                    <FileCode className="w-4 h-4 text-[#D4A477]" />
                    <div>
                      <div className="font-semibold text-[11px] truncate">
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

      {/* Send Input Form */}
      <form
        onSubmit={handleSubmit}
        className="p-3 border-t border-white/10 bg-[#1B2737] flex items-center gap-2"
      >
        <Input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={t.sendChatPlaceholder}
          className="h-9 text-xs bg-white/10 border-white/10 text-white placeholder-white/40 focus-visible:ring-1 focus-visible:ring-[#739B85]"
        />
        <Button
          type="submit"
          size="sm"
          className="h-9 w-9 p-0 bg-[#293B52] text-white hover:bg-[#344A66] shrink-0 border border-white/15"
          title={t.sendBtn}
        >
          <Send className="w-4 h-4" />
        </Button>
      </form>
    </div>
  );
}
