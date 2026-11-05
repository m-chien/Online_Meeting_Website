"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  LogIn,
  Mic,
  MicOff,
  Video,
  VideoOff,
  ArrowRight,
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
import { useLanguage } from "@/lib/i18n";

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
  const [displayName, setDisplayName] = React.useState(isVietnamese ? "Thành viên MeetSpace" : "Alex Morgan");
  const [micOn, setMicOn] = React.useState(true);
  const [cameraOn, setCameraOn] = React.useState(true);
  const [error, setError] = React.useState("");

  React.useEffect(() => {
    setDisplayName(isVietnamese ? "Thành viên MeetSpace" : "Alex Morgan");
  }, [isVietnamese]);

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!meetingCode.trim()) {
      setError(isVietnamese ? "Vui lòng nhập mã cuộc họp hoặc đường dẫn URL." : "Please enter a valid Meeting ID or link.");
      return;
    }

    let code = meetingCode.trim();
    if (code.includes("/")) {
      const parts = code.split("/");
      code = parts[parts.length - 1];
    }

    onOpenChange(false);
    router.push(
      `/meeting/${encodeURIComponent(code)}?name=${encodeURIComponent(displayName)}&mic=${micOn}&cam=${cameraOn}`
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[460px] p-6 border-[#E5E9EE]">
        <form onSubmit={handleJoin}>
          <DialogHeader>
            <div className="flex items-center gap-2 mb-1">
              <span className="p-2 rounded-xl bg-[#E8EEF5] text-[#293B52]">
                <LogIn className="w-5 h-5" />
              </span>
              <DialogTitle className="text-xl">{t.joinModalTitle}</DialogTitle>
            </div>
            <DialogDescription>
              {t.joinModalDesc}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div>
              <label className="text-xs font-semibold text-[#263345] mb-1.5 block">
                {t.meetingCodeInputLabel}
              </label>
              <Input
                value={meetingCode}
                onChange={(e) => {
                  setMeetingCode(e.target.value);
                  setError("");
                }}
                placeholder={isVietnamese ? "Ví dụ: msp-sprint-sync hoặc dán link phòng" : "e.g. msp-sprint-sync or paste URL"}
                className="bg-white font-mono text-sm"
                autoFocus
              />
              {error && <p className="text-xs text-[#D77F7F] mt-1">{error}</p>}
            </div>

            <div>
              <label className="text-xs font-semibold text-[#263345] mb-1.5 block">
                {t.yourNameInputLabel}
              </label>
              <Input
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder={isVietnamese ? "Tên hiển thị của bạn" : "Your name"}
                className="bg-white"
              />
            </div>

            {/* Quick AV Pre-flight Toggles */}
            <div className="bg-[#EDF1F5] p-3.5 rounded-xl space-y-3">
              <span className="text-[11px] font-semibold text-[#7B8795] uppercase tracking-wider block">
                {isVietnamese ? "Cài đặt Micro & Camera trước khi vào" : "Pre-flight Audio & Video"}
              </span>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className={`p-1.5 rounded-lg ${micOn ? "bg-white text-[#293B52]" : "bg-[#D77F7F]/20 text-[#D77F7F]"}`}>
                    {micOn ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
                  </div>
                  <div>
                    <div className="text-xs font-medium text-[#263345]">Microphone</div>
                    <div className="text-[11px] text-[#7B8795]">{micOn ? (isVietnamese ? "Bật tiếng khi vào" : "Unmuted upon entry") : (isVietnamese ? "Tắt tiếng" : "Muted")}</div>
                  </div>
                </div>
                <Switch checked={micOn} onCheckedChange={setMicOn} />
              </div>

              <div className="flex items-center justify-between pt-1 border-t border-[#E5E9EE]">
                <div className="flex items-center gap-2.5">
                  <div className={`p-1.5 rounded-lg ${cameraOn ? "bg-white text-[#293B52]" : "bg-[#D77F7F]/20 text-[#D77F7F]"}`}>
                    {cameraOn ? <Video className="w-4 h-4" /> : <VideoOff className="w-4 h-4" />}
                  </div>
                  <div>
                    <div className="text-xs font-medium text-[#263345]">Camera Preview</div>
                    <div className="text-[11px] text-[#7B8795]">{cameraOn ? (isVietnamese ? "Bật camera" : "Camera enabled") : (isVietnamese ? "Tắt camera" : "Camera turned off")}</div>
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
              className="bg-[#293B52] text-white hover:bg-[#1E2D3E] flex items-center gap-1.5"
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

