"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Calendar, Check, Loader2, Lock, UserPlus, Video } from "lucide-react";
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
import { friendApi, meetingApi, type ApiFriendRelation } from "@/lib/api";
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
  const [participantsInput, setParticipantsInput] = React.useState("");
  const [friends, setFriends] = React.useState<ApiFriendRelation[]>([]);
  const [friendPickerOpen, setFriendPickerOpen] = React.useState(false);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const todayStr = getTodayDateInputValue();

  React.useEffect(() => {
    if (!open || meetingType !== "scheduled") return;
    let active = true;
    friendApi
      .getOverview()
      .then((overview) => {
        if (active) setFriends(overview.friends || []);
      })
      .catch(() => {
        if (active) setFriends([]);
      });
    return () => {
      active = false;
    };
  }, [meetingType, open]);

  const handleOpenChange = (isOpen: boolean) => {
    if (isOpen) {
      setErrorMessage(null);
      const freshSlot = getDefaultScheduleSlot();
      setScheduleDate(freshSlot.date);
      setScheduleStart(freshSlot.startTime);
      setScheduleEnd(freshSlot.endTime);
      setFriendPickerOpen(false);
    }
    onOpenChange(isOpen);
  };

  const toggleFriendEmail = (email: string) => {
    const normalized = email.trim().toLowerCase();
    if (!normalized) return;
    const current = participantsInput
      .split(/[,;\s]+/)
      .map((value) => value.trim())
      .filter(Boolean);
    const alreadyIncluded = current.some((value) => value.toLowerCase() === normalized);
    const next = alreadyIncluded
      ? current.filter((value) => value.toLowerCase() !== normalized)
      : [...current, email.trim()];
    setParticipantsInput(next.join(", "));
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
          allowRecording: true,
        });

        const inviteEmails = participantsInput
          .split(/[,;\s]+/)
          .map((email) => email.trim())
          .filter((email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email));
        const origin = typeof window !== "undefined" ? window.location.origin : "";
        const invitationResults = await Promise.allSettled(
          inviteEmails.map((email) =>
            meetingApi.inviteByEmail(
              meeting.id,
              email,
              `${origin}/meeting/${encodeURIComponent(meeting.meetingCode)}`
            )
          )
        );
        const invitedCount = invitationResults.filter((result) => result.status === "fulfilled").length;

        onOpenChange(false);
        if (onSuccess) onSuccess();
        setParticipantsInput("");
        toast.success(
          isVietnamese
            ? `Đã lưu lịch họp${invitedCount ? ` và gửi ${invitedCount} email mời` : ""}. Phòng sẽ tự mở đúng giờ.`
            : `Meeting scheduled${invitedCount ? ` and ${invitedCount} invitation(s) sent` : ""}. The room will open at its start time.`
        );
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
            {meetingType === "scheduled"
              ? isVietnamese
                ? "Lịch hẹn và mã tham gia sẽ được lưu ngay, nhưng phòng chỉ tự mở đúng giờ bắt đầu và tự đóng khi hết giờ."
                : "The schedule and join code are saved now, but the room opens only at its start time and closes at its end time."
              : isVietnamese
              ? "Mã phòng và đường dẫn mời họp (vd. msp-xxx-xxx) sẽ được tạo tự động."
              : "A unique meeting code and room link will be generated automatically."}
          </div>

          {meetingType === "scheduled" && (
            <>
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

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-medium text-ink block">
                    {isVietnamese ? "Mời qua email" : "Invite by email"}
                  </label>
                  {friends.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setFriendPickerOpen((value) => !value)}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-accent hover:underline cursor-pointer"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>
                        {friendPickerOpen
                          ? isVietnamese ? "Ẩn bạn bè" : "Hide friends"
                          : isVietnamese ? `Chọn từ Bạn bè (${friends.length})` : `Pick friends (${friends.length})`}
                      </span>
                    </button>
                  )}
                </div>
                {friendPickerOpen && friends.length > 0 && (
                  <div className="max-h-32 overflow-y-auto rounded-xl border border-line bg-paper-deep/45 p-1.5 space-y-1">
                    {friends.map((relation) => {
                      const email = relation.user.email || "";
                      const selected = participantsInput
                        .toLowerCase()
                        .split(/[,;\s]+/)
                        .includes(email.toLowerCase());
                      return (
                        <button
                          key={relation.friendshipId || relation.user.id}
                          type="button"
                          onClick={() => toggleFriendEmail(email)}
                          className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-left text-xs transition-colors cursor-pointer ${
                            selected ? "bg-accent-soft text-accent font-semibold" : "hover:bg-paper text-ink"
                          }`}
                        >
                          <span className="min-w-0 truncate">{relation.user.fullName} · {email}</span>
                          {selected && <Check className="w-3.5 h-3.5 text-accent shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                )}
                <Input
                  value={participantsInput}
                  onChange={(e) => setParticipantsInput(e.target.value)}
                  placeholder={isVietnamese ? "Email, cách nhau bởi dấu phẩy" : "Emails, separated by commas"}
                  className="h-9 text-xs"
                />
              </div>
            </>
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
