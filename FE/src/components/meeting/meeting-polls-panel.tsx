"use client";

import * as React from "react";
import { motion } from "motion/react";
import NumberFlow from "@number-flow/react";
import { useAutoAnimate } from "@formkit/auto-animate/react";
import {
  BarChart3,
  Plus,
  X,
  Check,
  Lock,
  Trash2,
  Send,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { PollItem } from "@/types";
import { useLanguage } from "@/lib/i18n";
import { cn } from "@/lib/utils";

interface MeetingPollsPanelProps {
  polls: PollItem[];
  currentVoterId: string;
  canModerate: boolean;
  onCreatePoll: (payload: {
    question: string;
    options: string[];
    allowMultiple: boolean;
  }) => Promise<void>;
  onVote: (pollId: string, optionId: string) => Promise<void>;
  onClosePoll: (pollId: string) => Promise<void>;
  onClose: () => void;
}

export function MeetingPollsPanel({
  polls,
  currentVoterId,
  canModerate,
  onCreatePoll,
  onVote,
  onClosePoll,
  onClose,
}: MeetingPollsPanelProps) {
  const { isVietnamese } = useLanguage();
  const [listRef] = useAutoAnimate<HTMLDivElement>({ duration: 180 });

  const [showCreateForm, setShowCreateForm] = React.useState(false);
  const [question, setQuestion] = React.useState("");
  const [options, setOptions] = React.useState<string[]>(["", ""]);
  const [allowMultiple, setAllowMultiple] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [formError, setFormError] = React.useState<string | null>(null);
  const [votingId, setVotingId] = React.useState<string | null>(null);

  const handleOptionChange = (index: number, value: string) => {
    setOptions((prev) => prev.map((opt, idx) => (idx === index ? value : opt)));
    setFormError(null);
  };

  const handleAddOption = () => {
    if (options.length >= 6) return;
    setOptions((prev) => [...prev, ""]);
  };

  const handleRemoveOption = (index: number) => {
    if (options.length <= 2) return;
    setOptions((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const cleanedQuestion = question.trim();
    const cleanedOptions = options.map((o) => o.trim()).filter(Boolean);

    if (!cleanedQuestion) {
      setFormError(isVietnamese ? "Vui lòng nhập câu hỏi bình chọn." : "Please enter a poll question.");
      return;
    }
    if (cleanedOptions.length < 2) {
      setFormError(isVietnamese ? "Cần ít nhất 2 lựa chọn trả lời." : "Please enter at least 2 options.");
      return;
    }

    setSubmitting(true);
    try {
      await onCreatePoll({
        question: cleanedQuestion,
        options: cleanedOptions,
        allowMultiple,
      });
      setQuestion("");
      setOptions(["", ""]);
      setAllowMultiple(false);
      setShowCreateForm(false);
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : isVietnamese
          ? "Không thể tạo bình chọn lúc này."
          : "Could not create poll."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleVoteClick = async (pollId: string, optionId: string) => {
    setVotingId(`${pollId}:${optionId}`);
    try {
      await onVote(pollId, optionId);
    } finally {
      setVotingId(null);
    }
  };

  const activeCount = polls.filter((p) => !p.closed).length;

  return (
    <aside className="w-80 sm:w-96 bg-room-soft border-l border-white/10 flex flex-col h-full text-white shrink-0 z-20">
      {/* Header */}
      <div className="p-4 border-b border-white/10 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <BarChart3 className="w-4 h-4 text-[#73B39F]" />
          <h3 className="text-sm font-semibold">
            {isVietnamese ? "Bình chọn nhanh" : "Live Polls"}
          </h3>
          {activeCount > 0 && (
            <span className="px-2 py-0.5 rounded-full bg-[#73B39F]/20 text-[#98D1BE] text-[11px] font-mono font-semibold">
              {activeCount}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng bình chọn"
          className="p-1.5 rounded-lg text-white/60 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Create Poll Action Bar / Form */}
      <div className="p-3.5 border-b border-white/10 bg-room/65">
        {!showCreateForm ? (
          <Button
            type="button"
            variant="accent"
            size="sm"
            onClick={() => setShowCreateForm(true)}
            className="w-full h-9 text-xs gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>{isVietnamese ? "Tạo câu hỏi bình chọn mới" : "Create new poll"}</span>
          </Button>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-white">
                {isVietnamese ? "Bình chọn mới" : "New poll"}
              </span>
              <button
                type="button"
                onClick={() => {
                  setShowCreateForm(false);
                  setFormError(null);
                }}
                className="text-[11px] text-white/60 hover:text-white cursor-pointer"
              >
                {isVietnamese ? "Đóng" : "Cancel"}
              </button>
            </div>

            <Input
              value={question}
              onChange={(e) => {
                setQuestion(e.target.value);
                setFormError(null);
              }}
              placeholder={
                isVietnamese
                  ? "Ví dụ: Chọn phương án giao diện trang chủ?"
                  : "e.g. Which design option should we ship?"
              }
              className="h-9 text-xs bg-room-soft border-white/15 text-white placeholder:text-white/40"
              required
            />

            <div className="space-y-2">
              {options.map((opt, idx) => (
                <div key={idx} className="flex items-center gap-1.5">
                  <Input
                    value={opt}
                    onChange={(e) => handleOptionChange(idx, e.target.value)}
                    placeholder={`${isVietnamese ? "Lựa chọn" : "Option"} ${idx + 1}`}
                    className="h-8 text-xs bg-room-soft border-white/15 text-white placeholder:text-white/40"
                    required
                  />
                  {options.length > 2 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveOption(idx)}
                      className="p-1.5 rounded-lg text-white/50 hover:text-[#D9867C] hover:bg-white/10 cursor-pointer"
                      aria-label="Xóa lựa chọn"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
              {options.length < 6 && (
                <button
                  type="button"
                  onClick={handleAddOption}
                  className="text-[11px] font-medium text-[#73B39F] hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                  <span>{isVietnamese ? "Thêm lựa chọn" : "Add option"}</span>
                </button>
              )}
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="text-[11px] text-white/75">
                {isVietnamese ? "Cho phép chọn nhiều đáp án" : "Allow multiple choices"}
              </span>
              <Switch checked={allowMultiple} onCheckedChange={setAllowMultiple} />
            </div>

            {formError && (
              <p className="text-[11px] text-[#F2CFCB] bg-[#C76D63]/20 border border-[#C76D63]/40 px-2.5 py-1.5 rounded-lg">
                {formError}
              </p>
            )}

            <Button
              type="submit"
              variant="accent"
              size="sm"
              disabled={submitting}
              className="w-full h-9 text-xs gap-1.5"
            >
              <Send className="w-3.5 h-3.5" />
              <span>
                {submitting
                  ? isVietnamese
                    ? "Đang phát..."
                    : "Launching..."
                  : isVietnamese
                  ? "Phát bình chọn ngay"
                  : "Launch poll"}
              </span>
            </Button>
          </form>
        )}
      </div>

      {/* Live Poll Cards List */}
      <div ref={listRef} className="flex-1 overflow-y-auto p-3.5 space-y-3.5">
        {polls.length === 0 ? (
          <div className="py-14 px-4 text-center space-y-2.5">
            <div className="w-11 h-11 rounded-2xl bg-white/8 border border-white/10 text-[#73B39F] mx-auto flex items-center justify-center">
              <BarChart3 className="w-5 h-5" />
            </div>
            <p className="text-xs font-semibold text-white">
              {isVietnamese ? "Chưa có cuộc bình chọn nào" : "No polls yet"}
            </p>
            <p className="text-[11px] text-white/55 leading-relaxed">
              {isVietnamese
                ? "Tạo một câu hỏi để lấy ý kiến cả phòng theo thời gian thực."
                : "Create a quick poll to gather live responses from everyone in the room."}
            </p>
          </div>
        ) : (
          polls.map((poll) => {
            const totalVotes = Math.max(0, poll.totalVotes || 0);
            return (
              <div
                key={poll.id}
                className="rounded-2xl bg-room border border-white/12 p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold",
                          poll.closed
                            ? "bg-white/10 text-white/60"
                            : "bg-[#73B39F]/20 text-[#98D1BE]"
                        )}
                      >
                        {!poll.closed && (
                          <span className="w-1.5 h-1.5 rounded-full bg-[#73B39F] animate-pulse" />
                        )}
                        {poll.closed
                          ? isVietnamese
                            ? "Đã kết thúc"
                            : "Closed"
                          : isVietnamese
                          ? "Đang bình chọn"
                          : "Live"}
                      </span>
                      {poll.allowMultiple && (
                        <span className="text-[10px] text-white/45">
                          {isVietnamese ? "Chọn nhiều" : "Multi-choice"}
                        </span>
                      )}
                    </div>
                    <h4 className="text-xs sm:text-[13px] font-bold text-white leading-snug">
                      {poll.question}
                    </h4>
                    <p className="text-[10px] text-white/50">
                      {isVietnamese ? "Tạo bởi" : "By"} {poll.createdByName}
                    </p>
                  </div>
                </div>

                {/* Options with Live Spring Percentage Bars */}
                <div className="space-y-2">
                  {poll.options.map((opt) => {
                    const pct = totalVotes > 0 ? Math.round((opt.votes / totalVotes) * 100) : 0;
                    const votedByMe = opt.voterIds?.includes(currentVoterId);
                    const isBusy = votingId === `${poll.id}:${opt.id}`;

                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={poll.closed || isBusy}
                        onClick={() => handleVoteClick(poll.id, opt.id)}
                        className={cn(
                          "relative w-full text-left rounded-xl border overflow-hidden px-3 py-2.5 transition-all",
                          poll.closed ? "cursor-default" : "cursor-pointer",
                          votedByMe
                            ? "border-[#73B39F] bg-[#73B39F]/12"
                            : "border-white/12 bg-white/5 hover:border-white/25"
                        )}
                      >
                        {/* Animated Live Result Fill Bar */}
                        <motion.div
                          initial={false}
                          animate={{ width: `${pct}%` }}
                          transition={{ type: "spring", stiffness: 220, damping: 28 }}
                          aria-hidden="true"
                          className={cn(
                            "absolute inset-y-0 left-0 pointer-events-none",
                            votedByMe ? "bg-[#73B39F]/28" : "bg-white/10"
                          )}
                        />

                        <div className="relative z-10 flex items-center justify-between gap-2 text-xs">
                          <span className="flex items-center gap-2 min-w-0">
                            <span
                              className={cn(
                                "w-4 h-4 rounded-full border flex items-center justify-center shrink-0",
                                votedByMe
                                  ? "bg-[#73B39F] border-[#73B39F] text-[#131C19]"
                                  : "border-white/30"
                              )}
                            >
                              {votedByMe && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                            </span>
                            <span className="font-medium text-white truncate">{opt.text}</span>
                          </span>

                          <span className="font-mono text-[11px] font-semibold text-white/85 shrink-0 tabular-nums">
                            {pct}%
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Poll Footer */}
                <div className="pt-2 border-t border-white/10 flex items-center justify-between text-[11px] text-white/55">
                  <span className="font-mono tabular-nums">
                    <NumberFlow value={poll.totalVoters} />{" "}
                    {isVietnamese ? "người đã bình chọn" : "voters"}
                  </span>

                  {!poll.closed && (canModerate || poll.createdById === currentVoterId) && (
                    <button
                      type="button"
                      onClick={() => onClosePoll(poll.id)}
                      className="inline-flex items-center gap-1 text-[#D9867C] hover:underline font-medium cursor-pointer"
                    >
                      <Lock className="w-3 h-3" />
                      <span>{isVietnamese ? "Đóng bình chọn" : "Close poll"}</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
}
