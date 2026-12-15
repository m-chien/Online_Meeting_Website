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
    <aside className="w-80 sm:w-96 bg-paper border-l border-line flex flex-col h-full text-ink shrink-0 z-20">
      {/* Header */}
      <div className="p-4 border-b border-line flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <BarChart3 className="w-4 h-4 text-accent" />
          <h3 className="text-sm font-bold text-ink">
            {isVietnamese ? "Bình chọn nhanh" : "Live Polls"}
          </h3>
          {activeCount > 0 && (
            <span className="px-2 py-0.5 rounded-full bg-accent-soft text-accent text-[11px] font-mono font-semibold">
              {activeCount}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng bình chọn"
          className="p-1.5 rounded-lg text-ink-soft hover:text-ink hover:bg-paper-deep transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Create Poll Action Bar / Form */}
      <div className="p-3.5 border-b border-line bg-paper-deep/45">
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
              <span className="text-xs font-bold text-ink">
                {isVietnamese ? "Bình chọn mới" : "New poll"}
              </span>
              <button
                type="button"
                onClick={() => {
                  setShowCreateForm(false);
                  setFormError(null);
                }}
                className="text-[11px] text-ink-soft hover:text-ink cursor-pointer"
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
              className="h-9 text-xs"
              required
            />

            <div className="space-y-2">
              {options.map((opt, idx) => (
                <div key={idx} className="flex items-center gap-1.5">
                  <Input
                    value={opt}
                    onChange={(e) => handleOptionChange(idx, e.target.value)}
                    placeholder={`${isVietnamese ? "Lựa chọn" : "Option"} ${idx + 1}`}
                    className="h-8 text-xs"
                    required
                  />
                  {options.length > 2 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveOption(idx)}
                      className="p-1.5 rounded-lg text-ink-soft hover:text-coral hover:bg-paper-deep cursor-pointer"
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
                  className="text-[11px] font-semibold text-accent hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                  <span>{isVietnamese ? "Thêm lựa chọn" : "Add option"}</span>
                </button>
              )}
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="text-[11px] text-ink-soft font-medium">
                {isVietnamese ? "Cho phép chọn nhiều đáp án" : "Allow multiple choices"}
              </span>
              <Switch checked={allowMultiple} onCheckedChange={setAllowMultiple} />
            </div>

            {formError && (
              <p className="text-[11px] text-danger bg-coral-soft border border-coral/30 px-2.5 py-1.5 rounded-lg">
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
            <div className="w-11 h-11 rounded-2xl bg-accent-soft border border-accent/20 text-accent mx-auto flex items-center justify-center">
              <BarChart3 className="w-5 h-5" />
            </div>
            <p className="text-xs font-bold text-ink">
              {isVietnamese ? "Chưa có cuộc bình chọn nào" : "No polls yet"}
            </p>
            <p className="text-[11px] text-ink-soft leading-relaxed">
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
                className="rounded-2xl bg-canvas/80 border border-line p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold",
                          poll.closed
                            ? "bg-paper-deep text-ink-soft"
                            : "bg-accent-soft text-accent"
                        )}
                      >
                        {!poll.closed && (
                          <span className="w-1.5 h-1.5 rounded-full bg-moss animate-pulse" />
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
                        <span className="text-[10px] text-ink-soft">
                          {isVietnamese ? "Chọn nhiều" : "Multi-choice"}
                        </span>
                      )}
                    </div>
                    <h4 className="text-xs sm:text-[13px] font-bold text-ink leading-snug">
                      {poll.question}
                    </h4>
                    <p className="text-[10px] text-ink-soft">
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
                            ? "border-accent bg-accent-soft/45"
                            : "border-line bg-paper hover:border-accent/40"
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
                            votedByMe ? "bg-accent/20" : "bg-paper-deep/85"
                          )}
                        />

                        <div className="relative z-10 flex items-center justify-between gap-2 text-xs">
                          <span className="flex items-center gap-2 min-w-0">
                            <span
                              className={cn(
                                "w-4 h-4 rounded-full border flex items-center justify-center shrink-0",
                                votedByMe
                                  ? "bg-accent border-accent text-accent-ink"
                                  : "border-line bg-paper"
                              )}
                            >
                              {votedByMe && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                            </span>
                            <span className="font-semibold text-ink truncate">{opt.text}</span>
                          </span>

                          <span className="font-mono text-[11px] font-bold text-ink shrink-0 tabular-nums">
                            {pct}%
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Poll Footer */}
                <div className="pt-2 border-t border-line flex items-center justify-between text-[11px] text-ink-soft">
                  <span className="font-mono tabular-nums">
                    <NumberFlow value={poll.totalVoters} />{" "}
                    {isVietnamese ? "người đã bình chọn" : "voters"}
                  </span>

                  {!poll.closed && (canModerate || poll.createdById === currentVoterId) && (
                    <button
                      type="button"
                      onClick={() => onClosePoll(poll.id)}
                      className="inline-flex items-center gap-1 text-coral hover:underline font-semibold cursor-pointer"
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
