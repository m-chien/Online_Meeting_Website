"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Mic, MicOff, Video, VideoOff, LogIn } from "lucide-react";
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
import { authApi } from "@/lib/api";
import { useLanguage } from "@/lib/i18n";
import { useActiveMeeting } from "@/lib/active-meeting";
import { normalizeRoomCode } from "@/lib/utils";

interface JoinMeetingDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function JoinMeetingDialog({
  open,
  onOpenChange,
}: JoinMeetingDialogProps) {
  const router = useRouter();
  const { t, isVietnamese } = useLanguage();
  const { isBlockedFromAction, notifyBlocked } = useActiveMeeting();
  const [meetingCode, setMeetingCode] = React.useState("");
  const [displayName, setDisplayName] = React.useState("");
  const [micOn, setMicOn] = React.useState(true);
  const [cameraOn, setCameraOn] = React.useState(true);
  const [error, setError] = React.useState("");

  React.useEffect(() => {
    if (!open || typeof window === "undefined") return;
    if (!window.localStorage.getItem("meetspace_token")) return;
    let active = true;
    authApi
      .getMe()
      .then((user) => {
        if (active && user?.fullName) {
          setDisplayName((prev) => prev || user.fullName);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [open]);

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    const code = normalizeRoomCode(meetingCode);
    if (!code) {
      setError(
        isVietnamese
          ? "Vui lòng nhập mã cuộc họp hoặc dán liên kết."
          : "Please enter a valid meeting code or link."
      );
      return;
    }

    if (isBlockedFromAction(code)) {
      notifyBlocked(isVietnamese);
      setError(
        isVietnamese
          ? "Bạn đang ở trong một phòng họp khác. Hãy kết thúc phòng hiện tại trước."
          : "You are already in another active meeting. End or leave it first."
      );
      return;
    }

    const finalName =
      displayName.trim() ||
      `${isVietnamese ? "Khách" : "Guest"} ${Math.floor(10 + Math.random() * 90)}`;

    onOpenChange(false);
    router.push(
      `/meeting/${encodeURIComponent(code)}?name=${encodeURIComponent(finalName)}&mic=${micOn}&cam=${cameraOn}`
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[440px] p-6">
        <form onSubmit={handleJoin}>
          <DialogHeader>
            <div className="flex items-center gap-2.5 mb-1">
              <span className="w-9 h-9 rounded-lg bg-accent/10 text-accent flex items-center justify-center">
                <LogIn className="w-4 h-4" />
              </span>
              <DialogTitle className="text-lg font-semibold">{t.joinModalTitle}</DialogTitle>
            </div>
            <DialogDescription>{t.joinModalDesc}</DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-ink block">
                {t.meetingCodeInputLabel}
              </label>
              <Input
                value={meetingCode}
                onChange={(e) => {
                  setMeetingCode(e.target.value);
                  setError("");
                }}
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                placeholder={isVietnamese ? "Ví dụ: msp-xxx-xxx hoặc dán liên kết" : "e.g. msp-xxx-xxx or paste URL"}
                className="font-mono text-sm h-10"
                autoFocus
              />
              {error && <p className="text-xs text-danger">{error}</p>}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-ink block">
                {t.yourNameInputLabel}
              </label>
              <Input
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder={isVietnamese ? "Nhập tên của bạn..." : "Your name..."}
                className="h-10"
              />
            </div>

            <div className="bg-paper-deep/50 border border-line p-3.5 rounded-xl space-y-3">
              <span className="text-xs font-medium text-ink-soft block">
                {isVietnamese ? "Thiết bị khi vào phòng" : "Audio & video on join"}
              </span>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                      micOn ? "bg-moss/10 text-moss" : "bg-danger/10 text-danger"
                    }`}
                  >
                    {micOn ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
                  </div>
                  <div>
                    <div className="text-xs font-medium text-ink">Micro</div>
                    <div className="text-[11px] text-ink-soft">
                      {micOn ? (isVietnamese ? "Bật tiếng" : "Unmuted") : (isVietnamese ? "Tắt tiếng" : "Muted")}
                    </div>
                  </div>
                </div>
                <Switch checked={micOn} onCheckedChange={setMicOn} />
              </div>

              <div className="flex items-center justify-between pt-2.5 border-t border-line">
                <div className="flex items-center gap-2.5">
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                      cameraOn ? "bg-accent/10 text-accent" : "bg-danger/10 text-danger"
                    }`}
                  >
                    {cameraOn ? <Video className="w-4 h-4" /> : <VideoOff className="w-4 h-4" />}
                  </div>
                  <div>
                    <div className="text-xs font-medium text-ink">Camera</div>
                    <div className="text-[11px] text-ink-soft">
                      {cameraOn ? (isVietnamese ? "Bật camera" : "Camera on") : (isVietnamese ? "Tắt camera" : "Camera off")}
                    </div>
                  </div>
                </div>
                <Switch checked={cameraOn} onCheckedChange={setCameraOn} />
              </div>
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              {t.cancel}
            </Button>
            <Button type="submit" variant="accent">
              {t.joinRoomBtn}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
