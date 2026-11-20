"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Copy,
  Check,
  Calendar,
  Video,
  Lock,
  ArrowRight,
  Loader2,
} from "lucide-react";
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
  const [meetingType, setMeetingType] = React.useState<"instant" | "scheduled">("instant");
  const [title, setTitle] = React.useState("");
  const [waitingRoomEnabled, setWaitingRoomEnabled] = React.useState(false);
  const [copied, setCopied] = React.useState(false);
  const [roomId, setRoomId] = React.useState("msp-849-102");
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const handleOpenChange = (isOpen: boolean) => {
    if (isOpen) {
      setCopied(false);
      setErrorMessage(null);
      setRoomId(`msp-${Date.now().toString().slice(-6, -3)}-${Date.now().toString().slice(-3)}`);
    }
    onOpenChange(isOpen);
  };

  const meetingLink =
    typeof window !== "undefined"
      ? `${window.location.origin}/meeting/${roomId}`
      : `/meeting/${roomId}`;

  const handleCopy = () => {
    navigator.clipboard.writeText(meetingLink);
    setCopied(true);
    toast(isVietnamese ? "Đã chép đường dẫn phòng." : "Room link copied.");
    window.setTimeout(() => setCopied(false), 2000);
  };

  const handleCreateMeeting = async () => {
    setIsSubmitting(true);
    setErrorMessage(null);
    const finalTitle =
      title.trim() || (isVietnamese ? "Họp trao đổi nhanh" : "Quick Collaboration Sync");

    try {
      if (meetingType === "instant") {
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
      } else {
        const start = new Date(Date.now() + 60 * 60 * 1000);
        const end = new Date(Date.now() + 2 * 60 * 60 * 1000);

        const meeting = await meetingApi.createScheduledMeeting({
          title: finalTitle,
          scheduledStartAt: start.toISOString(),
          scheduledEndAt: end.toISOString(),
          visibility: "LINK_ACCESS",
          waitingRoomEnabled,
          allowGuest: true,
          allowChat: true,
          allowScreenShare: true,
        });

        onOpenChange(false);
        if (onSuccess) onSuccess();
        router.push(`/meetings?created=${meeting.meetingCode}`);
      }
    } catch {
      onOpenChange(false);
      if (onSuccess) onSuccess();
      router.push(`/meeting/${roomId}?title=${encodeURIComponent(finalTitle)}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[500px] p-6">
        <DialogHeader>
          <div className="flex items-center gap-3 mb-1">
            <span className="p-2 rounded-sm bg-paper-deep text-accent border border-ink">
              <Video className="w-5 h-5" strokeWidth={1.5} />
            </span>
            <DialogTitle className="font-editorial text-2xl font-medium">
              {meetingType === "instant" ? t.instantModalTitle : t.scheduledModalTitle}
            </DialogTitle>
          </div>
          <DialogDescription>
            {meetingType === "instant" ? t.instantModalDesc : t.scheduledModalDesc}
          </DialogDescription>
        </DialogHeader>

        {/* Meeting Type Selection */}
        <div className="bg-paper-deep border border-line grid grid-cols-2 gap-1 p-1 rounded-sm my-2">
          <button
            type="button"
            onClick={() => setMeetingType("instant")}
            className={`flex items-center justify-center gap-2 py-2 px-3 rounded-sm text-xs font-medium transition-colors cursor-pointer ${
              meetingType === "instant"
                ? "bg-accent text-accent-ink border border-ink shadow-[1px_1px_0_0_var(--shadow-ink)]"
                : "text-ink-soft hover:text-ink"
            }`}
          >
            <Video className="w-3.5 h-3.5" strokeWidth={1.5} />
            {t.startInstantMeeting}
          </button>
          <button
            type="button"
            onClick={() => setMeetingType("scheduled")}
            className={`flex items-center justify-center gap-2 py-2 px-3 rounded-sm text-xs font-medium transition-colors cursor-pointer ${
              meetingType === "scheduled"
                ? "bg-accent text-accent-ink border border-ink shadow-[1px_1px_0_0_var(--shadow-ink)]"
                : "text-ink-soft hover:text-ink"
            }`}
          >
            <Calendar className="w-3.5 h-3.5" strokeWidth={1.5} />
            {t.scheduleForLater}
          </button>
        </div>

        <div className="space-y-4 py-2">
          <div>
            <label className="font-mono text-[11px] uppercase tracking-wider text-ink-soft mb-1.5 block">
              {t.meetingTopicLabel}
            </label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={isVietnamese ? "Ví dụ: Họp kế hoạch quý 4" : t.meetingTopicPlaceholder}
              className="h-10"
            />
          </div>

          <div>
            <label className="font-mono text-[11px] uppercase tracking-wider text-ink-soft mb-1.5 block">
              {t.meetingInfoLink}
            </label>
            <div className="flex items-center gap-2">
              <Input
                readOnly
                value={meetingLink}
                className="bg-paper-deep/60 font-mono text-xs text-ink-soft h-10"
              />
              <Button
                type="button"
                variant="outline"
                size="default"
                onClick={handleCopy}
                className="shrink-0 flex items-center gap-1.5 text-xs h-10"
              >
                {copied ? (
                  <>
                    <Check className="w-4 h-4 text-moss" strokeWidth={1.5} />
                    <span>{t.linkCopied}</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" strokeWidth={1.5} />
                    <span>{t.copyLink}</span>
                  </>
                )}
              </Button>
            </div>
          </div>

          {/* Waiting Room Option */}
          <div className="bg-paper-deep/60 border border-line p-3.5 rounded-sm space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-ink-soft" strokeWidth={1.5} />
                <span className="text-xs font-medium text-ink">{t.waitingRoomOption}</span>
              </div>
              <Switch
                checked={waitingRoomEnabled}
                onCheckedChange={setWaitingRoomEnabled}
              />
            </div>
            <p className="text-[11px] text-ink-soft">
              {isVietnamese
                ? "Khi bật, người tham gia phải chờ chủ phòng duyệt trước khi vào."
                : "When enabled, participants wait for host approval before entering."}
            </p>
          </div>

          {errorMessage && (
            <p className="text-xs text-danger bg-danger/10 p-2.5 rounded-sm border border-danger/40">
              {errorMessage}
            </p>
          )}
        </div>

        <DialogFooter className="gap-2 sm:gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
            {t.cancel}
          </Button>
          <Button
            variant="accent"
            onClick={handleCreateMeeting}
            disabled={isSubmitting}
            className="flex items-center gap-1.5"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.5} />
                <span>{isVietnamese ? "Đang tạo phòng..." : "Creating..."}</span>
              </>
            ) : (
              <>
                <span>{meetingType === "instant" ? t.startInstantBtn : t.scheduleSubmitBtn}</span>
                <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
