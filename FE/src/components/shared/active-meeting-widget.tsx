"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { PhoneOff, ArrowUpRight, Video, Crown } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useActiveMeeting } from "@/lib/active-meeting";
import { useLanguage } from "@/lib/i18n";

/**
 * Floating Mini-Window shown across dashboard pages whenever the user clicked
 * the Back arrow (<) to step out of an active meeting temporarily.
 */
export function ActiveMeetingWidget() {
  const router = useRouter();
  const { isVietnamese } = useLanguage();
  const { activeMeeting, endOrLeaveActiveMeeting } = useActiveMeeting();
  const [nowMs, setNowMs] = React.useState<number>(() => Date.now());
  const [closing, setClosing] = React.useState(false);
  const [confirmOpen, setConfirmOpen] = React.useState(false);

  React.useEffect(() => {
    if (!activeMeeting?.minimized) return;
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [activeMeeting?.minimized]);

  if (!activeMeeting || !activeMeeting.minimized) {
    return null;
  }

  const elapsedSec = Math.max(0, Math.floor((nowMs - activeMeeting.enteredAt) / 1000));
  const mins = Math.floor(elapsedSec / 60)
    .toString()
    .padStart(2, "0");
  const secs = (elapsedSec % 60).toString().padStart(2, "0");

  const handleReturn = () => {
    router.push(
      `/meeting/${encodeURIComponent(activeMeeting.roomId)}?title=${encodeURIComponent(
        activeMeeting.title
      )}&name=${encodeURIComponent(activeMeeting.displayName)}`
    );
  };

  const handleConfirmExit = async (mode: "self" | "all") => {
    if (closing) return;
    setClosing(true);
    setConfirmOpen(false);
    try {
      await endOrLeaveActiveMeeting(mode);
      toast.success(
        mode === "all"
          ? isVietnamese
            ? "Đã đóng phòng họp cho tất cả mọi người."
            : "Ended meeting room for everyone."
          : isVietnamese
          ? "Đã rời khỏi phòng họp."
          : "Left the meeting room."
      );
    } finally {
      setClosing(false);
    }
  };

  return (
    <>
      <div
        role="region"
        aria-label={isVietnamese ? "Cuộc họp đang tham gia" : "Active meeting"}
        className="fixed bottom-20 md:bottom-6 right-4 md:right-6 z-40 w-[calc(100vw-2rem)] max-w-sm rounded-2xl bg-paper border-2 border-coral/45 shadow-2xl overflow-hidden"
      >
        <div className="px-4 py-2 bg-coral-soft border-b border-coral/25 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-2.5 h-2.5 rounded-full bg-coral animate-led-breathe shrink-0" />
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#A34B42] dark:text-[#E59990] truncate">
              {isVietnamese ? "Đang trong cuộc họp" : "In active meeting"}
            </span>
          </div>
          <span className="font-mono text-xs font-semibold text-ink tabular-nums shrink-0">
            {mins}:{secs}
          </span>
        </div>

        <div className="p-4 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <Video className="w-3.5 h-3.5 text-accent shrink-0" />
                <p className="text-sm font-bold text-ink truncate">{activeMeeting.title}</p>
              </div>
              <div className="flex items-center gap-2 mt-1">
                <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-paper-deep border border-line text-ink-soft">
                  {activeMeeting.roomId}
                </span>
                {activeMeeting.isHost && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-accent">
                    <Crown className="w-3 h-3" />
                    {isVietnamese ? "Chủ phòng" : "Host"}
                  </span>
                )}
              </div>
            </div>
          </div>

          <p className="text-[11px] text-ink-soft leading-relaxed">
            {isVietnamese
              ? "Tạm khóa tạo phòng mới và vào phòng khác cho tới khi bạn kết thúc phòng này."
              : "Creating or joining other rooms is locked while this session is active."}
          </p>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="accent"
              onClick={handleReturn}
              className="flex-1 h-9 text-xs gap-1.5"
            >
              <span>{isVietnamese ? "Quay lại phòng" : "Return to room"}</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Button>
            <Button
              type="button"
              size="sm"
              variant="live"
              disabled={closing}
              onClick={() => setConfirmOpen(true)}
              className="h-9 px-3 text-xs gap-1.5 shrink-0"
            >
              <PhoneOff className="w-3.5 h-3.5" />
              <span>{isVietnamese ? "Rời / Tắt" : "Exit"}</span>
            </Button>
          </div>
        </div>
      </div>

      {/* Choice Modal from Minimized Widget */}
      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent className="sm:max-w-[430px]">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold">
              {activeMeeting.isHost
                ? isVietnamese
                  ? "Rời khỏi hay kết thúc cuộc họp?"
                  : "Leave or end this meeting?"
                : isVietnamese
                ? "Rời khỏi phòng họp?"
                : "Leave meeting?"}
            </DialogTitle>
            <DialogDescription>
              {activeMeeting.isHost
                ? isVietnamese
                  ? `Chọn chỉ thoát một mình hoặc đóng hẳn phòng "${activeMeeting.title}" cho tất cả mọi người.`
                  : `Leave "${activeMeeting.title}" by yourself or end it for everyone.`
                : isVietnamese
                ? `Chỉ mình bạn thoát khỏi phòng "${activeMeeting.title}". Nếu phòng trống, phòng sẽ tự động đóng.`
                : `Leave "${activeMeeting.title}". Empty rooms close automatically.`}
            </DialogDescription>
          </DialogHeader>

          {activeMeeting.isHost ? (
            <div className="space-y-2.5 pt-2">
              <Button
                type="button"
                variant="destructive"
                disabled={closing}
                onClick={() => handleConfirmExit("all")}
                className="w-full h-auto py-3 px-4 flex flex-col items-start text-left gap-0.5"
              >
                <span className="text-xs font-bold">
                  {isVietnamese ? "Kết thúc cho tất cả mọi người" : "End meeting for everyone"}
                </span>
                <span className="text-[11px] font-normal opacity-85">
                  {isVietnamese
                    ? "Đóng phòng họp ngay và đưa toàn bộ thành viên ra ngoài."
                    : "Closes the room immediately for everyone."}
                </span>
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={closing}
                onClick={() => handleConfirmExit("self")}
                className="w-full h-auto py-3 px-4 flex flex-col items-start text-left gap-0.5"
              >
                <span className="text-xs font-bold text-ink">
                  {isVietnamese ? "Chỉ rời khỏi cuộc họp (mình bạn)" : "Leave meeting (just me)"}
                </span>
                <span className="text-[11px] font-normal text-ink-soft">
                  {isVietnamese
                    ? "Cuộc họp vẫn mở nếu còn người khác; tự đóng nếu phòng trống."
                    : "Room stays open if others remain; auto-closes if empty."}
                </span>
              </Button>
              <div className="pt-1 flex justify-end">
                <Button type="button" variant="ghost" size="sm" onClick={() => setConfirmOpen(false)} className="text-xs">
                  {isVietnamese ? "Hủy" : "Cancel"}
                </Button>
              </div>
            </div>
          ) : (
            <DialogFooter className="gap-2 mt-2">
              <Button variant="outline" onClick={() => setConfirmOpen(false)}>
                {isVietnamese ? "Hủy" : "Cancel"}
              </Button>
              <Button variant="destructive" disabled={closing} onClick={() => handleConfirmExit("self")}>
                {isVietnamese ? "Rời phòng" : "Leave room"}
              </Button>
            </DialogFooter>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
