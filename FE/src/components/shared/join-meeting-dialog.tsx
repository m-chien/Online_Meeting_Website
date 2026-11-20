"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  ArrowRight,
  LogIn,
} from "lucide-react";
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
      setError(isVietnamese ? "Vui lòng nhập mã cuộc họp hoặc đường dẫn URL." : "Please enter a valid Meeting ID or link.");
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
      <DialogContent className="sm:max-w-[460px] p-6">
        <form onSubmit={handleJoin}>
          <DialogHeader>
            <div className="flex items-center gap-3 mb-1">
              <span className="p-2 rounded-sm bg-paper-deep text-accent border border-ink">
                <LogIn className="w-5 h-5" strokeWidth={1.5} />
              </span>
              <DialogTitle className="font-editorial text-2xl font-medium">{t.joinModalTitle}</DialogTitle>
            </div>
            <DialogDescription>
              {t.joinModalDesc}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div>
              <label className="font-mono text-[11px] uppercase tracking-wider text-ink-soft mb-1.5 block">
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
                placeholder={isVietnamese ? "Ví dụ: msp-sprint-sync hoặc dán link phòng" : "e.g. msp-sprint-sync or paste URL"}
                className="font-mono text-sm h-10"
                autoFocus
              />
              {error && <p className="text-xs text-danger mt-1">{error}</p>}
            </div>

            <div>
              <label className="font-mono text-[11px] uppercase tracking-wider text-ink-soft mb-1.5 block">
                {t.yourNameInputLabel}
              </label>
              <Input
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder={isVietnamese ? "Nhập tên của bạn (ví dụ: Minh)..." : "Your name (e.g. Alex)..."}
                className="h-10"
              />
            </div>

            {/* Quick AV Pre-flight Toggles */}
            <div className="bg-paper-deep/60 border border-line p-3.5 rounded-sm space-y-3">
              <span className="font-mono text-[10px] font-medium text-ink-soft uppercase tracking-wider block">
                {isVietnamese ? "Cài đặt Micro & Camera trước khi vào" : "Pre-flight Audio & Video"}
              </span>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className={`p-2 rounded-sm border ${micOn ? "bg-paper border-ink text-moss" : "bg-danger/10 border-danger/40 text-danger"}`}>
                    {micOn ? <Mic className="w-4 h-4" strokeWidth={1.5} /> : <MicOff className="w-4 h-4" strokeWidth={1.5} />}
                  </div>
                  <div>
                    <div className="text-xs font-medium text-ink">Microphone</div>
                    <div className="text-[11px] text-ink-soft">{micOn ? (isVietnamese ? "Bật tiếng khi vào" : "Unmuted upon entry") : (isVietnamese ? "Tắt tiếng" : "Muted")}</div>
                  </div>
                </div>
                <Switch checked={micOn} onCheckedChange={setMicOn} />
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-line">
                <div className="flex items-center gap-2.5">
                  <div className={`p-2 rounded-sm border ${cameraOn ? "bg-paper border-ink text-ink" : "bg-danger/10 border-danger/40 text-danger"}`}>
                    {cameraOn ? <Video className="w-4 h-4" strokeWidth={1.5} /> : <VideoOff className="w-4 h-4" strokeWidth={1.5} />}
                  </div>
                  <div>
                    <div className="text-xs font-medium text-ink">Camera Preview</div>
                    <div className="text-[11px] text-ink-soft">{cameraOn ? (isVietnamese ? "Bật camera" : "Camera enabled") : (isVietnamese ? "Tắt camera" : "Camera turned off")}</div>
                  </div>
                </div>
                <Switch checked={cameraOn} onCheckedChange={setCameraOn} />
              </div>
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
            >
              {t.cancel}
            </Button>
            <Button
              type="submit"
              className="flex items-center gap-1.5"
            >
              <span>{t.joinRoomBtn}</span>
              <ArrowRight className="w-4 h-4" />
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
