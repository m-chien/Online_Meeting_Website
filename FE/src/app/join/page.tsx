"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  ArrowRight,
  ShieldCheck,
  ChevronLeft,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { useLanguage } from "@/lib/i18n";

export default function JoinPage() {
  const router = useRouter();
  const { t, isVietnamese } = useLanguage();
  const [meetingId, setMeetingId] = React.useState("msp-sprint-sync");
  const [displayName, setDisplayName] = React.useState(isVietnamese ? "Bạn (Tôi)" : "Alex Morgan");
  const [micOn, setMicOn] = React.useState(true);
  const [cameraOn, setCameraOn] = React.useState(true);
  const [error, setError] = React.useState("");

  React.useEffect(() => {
    setDisplayName(isVietnamese ? "Bạn (Tôi)" : "Alex Morgan");
  }, [isVietnamese]);

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!meetingId.trim()) {
      setError(isVietnamese ? "Vui lòng nhập mã cuộc họp hoặc liên kết hợp lệ." : "Please provide a valid Meeting ID or link.");
      return;
    }

    let code = meetingId.trim();
    if (code.includes("/")) {
      const parts = code.split("/");
      code = parts[parts.length - 1];
    }

    router.push(
      `/meeting/${encodeURIComponent(code)}?name=${encodeURIComponent(displayName)}&mic=${micOn}&cam=${cameraOn}`
    );
  };

  return (
    <div className="min-h-screen w-full bg-[#F5F6F4] flex flex-col justify-between p-4 sm:p-8">
      {/* Top Header */}
      <div className="flex items-center justify-between max-w-4xl mx-auto w-full">
        <Link
          href="/dashboard"
          className="flex items-center gap-1.5 text-xs font-semibold text-[#263345] hover:text-[#293B52] bg-white px-3 py-1.5 rounded-xl border border-[#E5E9EE] shadow-2xs"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>{isVietnamese ? "Về bảng điều khiển" : "Back to Dashboard"}</span>
        </Link>

        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-[#293B52] text-white flex items-center justify-center font-bold text-xs">
            M
          </div>
          <span className="font-bold text-sm text-[#263345]">MeetSpace</span>
        </div>
      </div>

      {/* Main Join Container */}
      <div className="max-w-4xl mx-auto w-full grid grid-cols-1 md:grid-cols-12 gap-8 my-auto items-center">
        {/* Left: AV Pre-flight Camera Preview (7 cols) */}
        <div className="md:col-span-7 space-y-4">
          <div className="relative w-full aspect-video rounded-3xl bg-[#1B2737] overflow-hidden border border-[#293B52]/30 shadow-xl flex items-center justify-center">
            {cameraOn ? (
              <img
                src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=800&auto=format&fit=crop&q=80"
                alt="Camera pre-flight preview"
                className="w-full h-full object-cover filter brightness-[0.92]"
              />
            ) : (
              <div className="flex flex-col items-center justify-center text-white/60">
                <VideoOff className="w-12 h-12 text-[#D77F7F] mb-2" />
                <span className="text-xs font-medium">{t.cameraDisabledNotice}</span>
              </div>
            )}

            {/* Quick floating AV controls on top of video */}
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-3 bg-black/60 backdrop-blur-md px-4 py-2 rounded-2xl border border-white/10">
              <button
                type="button"
                onClick={() => setMicOn(!micOn)}
                title={micOn ? t.micOff : t.micOn}
                className={`p-2 rounded-xl transition-colors ${
                  micOn
                    ? "bg-white/20 text-white hover:bg-white/30"
                    : "bg-[#D77F7F] text-white"
                }`}
              >
                {micOn ? <Mic className="w-4 h-4 text-[#739B85]" /> : <MicOff className="w-4 h-4" />}
              </button>

              <button
                type="button"
                onClick={() => setCameraOn(!cameraOn)}
                title={cameraOn ? t.cameraOff : t.cameraOn}
                className={`p-2 rounded-xl transition-colors ${
                  cameraOn
                    ? "bg-white/20 text-white hover:bg-white/30"
                    : "bg-[#D77F7F] text-white"
                }`}
              >
                {cameraOn ? <Video className="w-4 h-4 text-white" /> : <VideoOff className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs text-[#7B8795] px-2">
            <span>{isVietnamese ? "Kiểm tra Micro & Camera trước khi vào" : "Audio & Video Pre-flight check"}</span>
            <span className="flex items-center gap-1 text-[#739B85] font-semibold">
              <ShieldCheck className="w-3.5 h-3.5" />
              {isVietnamese ? "Hạ tầng sẵn sàng" : "Cluster ready"}
            </span>
          </div>
        </div>

        {/* Right: Meeting Join Form (5 cols) */}
        <div className="md:col-span-5 bg-white p-6 sm:p-8 rounded-3xl border border-[#E5E9EE] shadow-xl space-y-5">
          <div>
            <h2 className="text-xl font-extrabold text-[#263345] tracking-tight">
              {isVietnamese ? "Sẵn sàng tham gia?" : "Ready to connect?"}
            </h2>
            <p className="text-xs text-[#7B8795] mt-1">
              {isVietnamese
                ? "Nhập mã cuộc họp và kiểm tra thiết bị trước khi kết nối vào phòng."
                : "Enter the room ID and configure your preferences before entering."}
            </p>
          </div>

          <form onSubmit={handleJoin} className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-[#263345] mb-1.5 block">
                {t.meetingCodeInputLabel}
              </label>
              <Input
                value={meetingId}
                onChange={(e) => {
                  setMeetingId(e.target.value);
                  setError("");
                }}
                placeholder="Ví dụ: msp-sprint-sync"
                required
                className="font-mono text-xs h-10"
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
                placeholder={isVietnamese ? "Tên hiển thị của bạn" : "Alex Morgan"}
                required
                className="text-xs h-10"
              />
            </div>

            <div className="p-3.5 rounded-xl bg-[#EDF1F5] space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#263345]">
                  {isVietnamese ? "Tắt micro khi mới vào phòng" : "Join with microphone muted"}
                </span>
                <Switch checked={!micOn} onCheckedChange={(val) => setMicOn(!val)} />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#263345]">
                  {isVietnamese ? "Tắt camera khi mới vào phòng" : "Join with camera off"}
                </span>
                <Switch checked={!cameraOn} onCheckedChange={(val) => setCameraOn(!val)} />
              </div>
            </div>

            <Button
              type="submit"
              className="w-full bg-[#293B52] text-white hover:bg-[#1E2D3E] h-10 text-xs font-semibold shadow-xs flex items-center justify-center gap-2"
            >
              <span>{t.joinRoomBtn}</span>
              <ArrowRight className="w-4 h-4" />
            </Button>
          </form>
        </div>
      </div>

      {/* Footer */}
      <div className="text-center text-xs text-[#7B8795] max-w-4xl mx-auto w-full pt-4">
        MeetSpace End-to-End Encrypted WebRTC Architecture • MongoDB NoSQL
      </div>
    </div>
  );
}
