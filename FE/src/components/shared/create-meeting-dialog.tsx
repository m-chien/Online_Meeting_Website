"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Calendar, Video, Lock, Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { meetingApi } from "@/lib/api";
import { useLanguage } from "@/lib/i18n";
import { useActiveMeeting } from "@/lib/active-meeting";
import { getDefaultScheduleSlot, getTodayDateInputValue, validateScheduleSlot } from "@/lib/utils";

interface CreateMeetingDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export function CreateMeetingDialog({
  open,
  onOpenChange,
  onSuccess,
}: CreateMeetingDialogProps) {
  const router = useRouter();
  const { t, isVietnamese } = useLanguage();
  const { isBlockedFromAction, notifyBlocked } = useActiveMeeting();
  const [meetingType, setMeetingType] = React.useState<"instant" | "scheduled">("instant");
  const [title, setTitle] = React.useState("");
  const defaultSlot = React.useMemo(() => getDefaultScheduleSlot(), []);
  const [scheduleDate, setScheduleDate] = React.useState(defaultSlot.date);
  const [scheduleStart, setScheduleStart] = React.useState(defaultSlot.startTime);
  const [scheduleEnd, setScheduleEnd] = React.useState(defaultSlot.endTime);
  const [waitingRoomEnabled, setWaitingRoomEnabled] = React.useState(false);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const todayStr = getTodayDateInputValue();

  const handleOpenChange = (isOpen: boolean) => {
    if (isOpen) {
      setErrorMessage(null);
      const freshSlot = getDefaultScheduleSlot();
      setScheduleDate(freshSlot.date);
      setScheduleStart(freshSlot.startTime);
      setScheduleEnd(freshSlot.endTime);
    }
    onOpenChange(isOpen);
  };

  const handleCreateMeeting = async () => {
    setErrorMessage(null);
    if (isBlockedFromAction()) {
      notifyBlocked(isVietnamese);
      onOpenChange(false);
      return;
    }
    const finalTitle =
      title.trim() || (isVietnamese ? "Họp trao đổi nhanh" : "Quick Collaboration Sync");

    if (meetingType === "scheduled") {
      const check = validateScheduleSlot(scheduleDate, scheduleStart, scheduleEnd, isVietnamese);
      if (!check.valid) {
        setErrorMessage(check.message);
        return;
      }

      setIsSubmitting(true);
      try {
        const meeting = await meetingApi.createScheduledMeeting({
          title: finalTitle,
          scheduledStartAt: check.start.toISOString(),
          scheduledEndAt: check.end.toISOString(),
          visibility: "LINK_ACCESS",
          waitingRoomEnabled,
          allowGuest: true,
          allowChat: true,
          allowScreenShare: true,
        });

        onOpenChange(false);
        if (onSuccess) onSuccess();
        toast.success(isVietnamese ? "Đã đặt lịch cuộc họp mới." : "Scheduled meeting created.");
        router.push(`/meetings?created=${meeting.meetingCode}`);
      } catch (err) {
        const msg =
          err instanceof Error && err.message
            ? err.message
            : isVietnamese
            ? "Không thể đặt lịch họp."
            : "Could not schedule meeting.";
        setErrorMessage(msg);
        toast.error(msg);
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    setIsSubmitting(true);
    try {
      const meeting = await meetingApi.createInstantMeeting({
        title: finalTitle,
        allowChat: true,
        allowScreenShare: true,
        allowGuest: true,
        waitingRoomEnabled,
      });

      onOpenChange(false);
      if (onSuccess) onSuccess();
      router.push(`/meeting/${meeting.meetingCode}?title=${encodeURIComponent(meeting.title)}`);
    } catch (err) {
      const msg =
        err instanceof Error && err.message
          ? err.message
          : isVietnamese
          ? "Không thể tạo phòng họp. Vui lòng kiểm tra kết nối máy chủ hoặc đăng nhập lại."
          : "Could not create meeting room. Please check backend connection or sign in again.";
      setErrorMessage(msg);
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[480px] p-6">
        <DialogHeader>
          <div className="flex items-center gap-2.5 mb-1">
            <span className="w-9 h-9 rounded-lg bg-accent/10 text-accent flex items-center justify-center">
              <Video className="w-4 h-4" />
            </span>
            <DialogTitle className="text-lg font-semibold">
              {meetingType === "instant" ? t.instantModalTitle : t.scheduledModalTitle}
            </DialogTitle>
          </div>
          <DialogDescription>
            {meetingType === "instant" ? t.instantModalDesc : t.scheduledModalDesc}
          </DialogDescription>
        </DialogHeader>

        {/* Segmented Type Selector */}
        <div className="bg-paper-deep border border-line grid grid-cols-2 gap-1 p-1 rounded-lg my-1">
          <button
            type="button"
            onClick={() => setMeetingType("instant")}
            className={`flex items-center justify-center gap-2 py-2 px-3 rounded-md text-xs font-medium transition-colors cursor-pointer ${
              meetingType === "instant"
                ? "bg-paper text-ink shadow-xs"
                : "text-ink-soft hover:text-ink"
            }`}
          >
            <Video className="w-3.5 h-3.5" />
            {t.startInstantMeeting}
          </button>
          <button
            type="button"
            onClick={() => setMeetingType("scheduled")}
            className={`flex items-center justify-center gap-2 py-2 px-3 rounded-md text-xs font-medium transition-colors cursor-pointer ${
              meetingType === "scheduled"
                ? "bg-paper text-ink shadow-xs"
                : "text-ink-soft hover:text-ink"
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            {t.scheduleForLater}
          </button>
        </div>

        <div className="space-y-4 py-2">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-ink block">
              {t.meetingTopicLabel}
            </label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={isVietnamese ? "Ví dụ: Họp kế hoạch quý 4" : t.meetingTopicPlaceholder}
              className="h-10"
            />
          </div>

          <div className="bg-paper-deep/60 border border-line px-3.5 py-2.5 rounded-lg text-xs text-ink-soft">
            {isVietnamese
              ? "Mã phòng và đường dẫn mời họp (vd. msp-xxx-xxx) sẽ được tạo tự động."
              : "A unique meeting code and room link will be generated automatically."}
          </div>

          {meetingType === "scheduled" && (
            <div className="grid grid-cols-3 gap-2.5">
              <div className="space-y-1">
                <label className="text-xs font-medium text-ink block">
                  {isVietnamese ? "Ngày họp" : "Date"}
                </label>
                <Input
                  type="date"
                  min={todayStr}
                  value={scheduleDate}
                  onChange={(e) => {
                    setScheduleDate(e.target.value);
                    setErrorMessage(null);
                  }}
                  className="text-xs h-9"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-ink block">
                  {isVietnamese ? "Bắt đầu" : "Start"}
                </label>
                <Input
                  type="time"
                  value={scheduleStart}
                  onChange={(e) => {
                    setScheduleStart(e.target.value);
                    setErrorMessage(null);
                  }}
                  className="text-xs h-9"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-ink block">
                  {isVietnamese ? "Kết thúc" : "End"}
                </label>
                <Input
                  type="time"
                  value={scheduleEnd}
                  onChange={(e) => {
                    setScheduleEnd(e.target.value);
                    setErrorMessage(null);
                  }}
                  className="text-xs h-9"
                />
              </div>
            </div>
          )}

          {/* Waiting Room Option */}
          <div className="bg-paper-deep/50 border border-line p-3.5 rounded-xl space-y-1.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-ink-soft" />
                <span className="text-xs font-medium text-ink">{t.waitingRoomOption}</span>
              </div>
              <Switch
                checked={waitingRoomEnabled}
                onCheckedChange={setWaitingRoomEnabled}
              />
            </div>
            <p className="text-xs text-ink-soft">
              {isVietnamese
                ? "Khi bật, người tham gia cần được chủ phòng duyệt trước khi vào."
                : "When enabled, participants wait for host approval before entering."}
            </p>
          </div>

          {errorMessage && (
            <p className="text-xs text-danger bg-danger/10 p-2.5 rounded-lg border border-danger/25">
              {errorMessage}
            </p>
          )}
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
            {t.cancel}
          </Button>
          <Button
            variant="accent"
            onClick={handleCreateMeeting}
            disabled={isSubmitting}
            className="gap-1.5"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{isVietnamese ? "Đang tạo phòng..." : "Creating..."}</span>
              </>
            ) : (
              <span>{meetingType === "instant" ? t.startInstantBtn : t.scheduleSubmitBtn}</span>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
