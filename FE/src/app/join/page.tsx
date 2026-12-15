"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  ArrowLeft,
  Camera,
  SlidersHorizontal,
  Hash,
  User,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { MeetSpaceLogo } from "@/components/ui/brand-icons";
import { VoiceSpectrum } from "@/components/studio/voice-spectrum";
import { useLanguage } from "@/lib/i18n";
import { useActiveMeeting } from "@/lib/active-meeting";
import { cn, normalizeRoomCode } from "@/lib/utils";

function JoinPageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialRoom = searchParams.get("room") || "";
  const { isVietnamese } = useLanguage();
  const { activeMeeting, isBlockedFromAction, notifyBlocked } = useActiveMeeting();
  const [meetingId, setMeetingId] = React.useState(initialRoom);
  const [displayName, setDisplayName] = React.useState("");
  const [micOn, setMicOn] = React.useState(true);
  const [cameraOn, setCameraOn] = React.useState(true);
  const [selectedCamera, setSelectedCamera] = React.useState("Camera mặc định (HD 720p)");
  const [selectedMic, setSelectedMic] = React.useState("Micro tích hợp hệ thống");
  const [error, setError] = React.useState("");

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    const code = normalizeRoomCode(meetingId);
    if (!code) {
      setError(
        isVietnamese
          ? "Vui lòng nhập mã phòng hoặc dán liên kết cuộc họp."
          : "Please enter a valid meeting code or link."
      );
      return;
    }

    if (isBlockedFromAction(code)) {
      notifyBlocked(isVietnamese);
      setError(
        isVietnamese
          ? `Bạn đang ở trong phòng "${activeMeeting?.title}" (${activeMeeting?.roomId}). Hãy quay lại hoặc kết thúc phòng hiện tại trước khi vào phòng khác.`
          : `You are currently in "${activeMeeting?.title}" (${activeMeeting?.roomId}). Return to or end it before joining another room.`
      );
      return;
    }

    const finalName =
      displayName.trim() ||
      `${isVietnamese ? "Khách" : "Guest"} ${Math.floor(10 + Math.random() * 90)}`;

    router.push(
      `/meeting/${encodeURIComponent(code)}?name=${encodeURIComponent(finalName)}&mic=${micOn}&cam=${cameraOn}`
    );
  };

  return (
    <div className="min-h-screen w-full studio-canvas text-ink flex flex-col justify-between">
      {/* Top Bar */}
      <header className="bg-paper/80 backdrop-blur-md border-b border-line px-5 sm:px-8 h-16 flex items-center">
        <div className="max-w-6xl mx-auto w-full flex items-center justify-between gap-4">
          <Link
            href="/meetings"
            className="inline-flex items-center gap-2 text-xs font-semibold text-ink-soft hover:text-accent transition-colors rounded-lg py-1"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{isVietnamese ? "Quay lại danh sách" : "Back to meetings"}</span>
          </Link>

          <div className="flex items-center gap-2.5">
            <MeetSpaceLogo className="w-7 h-7" />
            <span className="text-sm font-bold tracking-tight text-ink">
              MeetSpace
            </span>
          </div>
        </div>
      </header>

      {/* Main Pre-join Broadcast Green Room */}
      <main className="max-w-6xl mx-auto w-full px-5 sm:px-8 py-8 lg:py-12 my-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* Left: Broadcast Stage 16:9 Preview */}
          <section
            className="lg:col-span-7 space-y-4"
            aria-label={isVietnamese ? "Kiểm tra camera và micro" : "Camera and microphone preview"}
          >
            <div className="relative w-full aspect-video rounded-2xl bg-paper-deep text-ink border border-line overflow-hidden flex items-center justify-center shadow-xs">
              <div className="studio-blueprint-grid absolute inset-0 opacity-75 pointer-events-none" />

              {cameraOn ? (
                <div className="relative z-10 flex flex-col items-center justify-center text-center px-6 space-y-3">
                  <div className="w-22 h-22 rounded-full bg-accent text-accent-ink border-2 border-paper shadow-sm flex items-center justify-center text-2xl font-bold">
                    {(displayName.trim() || "B").slice(0, 2).toUpperCase()}
                  </div>
                  <div className="space-y-1">
                    <p className="text-base font-bold text-ink">
                      {displayName.trim() || (isVietnamese ? "Bạn" : "You")}
                    </p>
                    <p className="text-xs text-ink-soft">
                      {isVietnamese
                        ? "Camera sẽ tự động bật khi bạn bước vào phòng"
                        : "Camera will start when you enter the room"}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="relative z-10 flex flex-col items-center justify-center text-center px-6 max-w-sm space-y-2.5">
                  <div className="w-12 h-12 rounded-full bg-coral-soft border border-coral/35 flex items-center justify-center text-coral">
                    <VideoOff className="w-5 h-5" />
                  </div>
                  <p className="text-base font-bold text-ink">
                    {isVietnamese ? "Camera đang tắt" : "Camera is off"}
                  </p>
                  <p className="text-xs text-ink-soft leading-relaxed">
                    {isVietnamese
                      ? "Bạn có thể bật lại camera bất cứ lúc nào trước hoặc trong cuộc họp."
                      : "You can turn your camera back on anytime before or during the call."}
                  </p>
                </div>
              )}

              {/* Top-left Tally Status Pills */}
              <div className="absolute top-4 left-4 z-10 flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-paper/90 backdrop-blur-md border border-line text-[11px] font-semibold text-ink shadow-xs">
                  <span className={cn("w-2 h-2 rounded-full", micOn ? "bg-moss tally-ready" : "bg-coral")} />
                  {micOn ? (isVietnamese ? "Mic bật" : "Mic on") : (isVietnamese ? "Mic tắt" : "Mic off")}
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-paper/90 backdrop-blur-md border border-line text-[11px] font-semibold text-ink shadow-xs">
                  <span className={cn("w-2 h-2 rounded-full", cameraOn ? "bg-moss tally-ready" : "bg-coral")} />
                  {cameraOn ? (isVietnamese ? "Cam bật" : "Cam on") : (isVietnamese ? "Cam tắt" : "Cam off")}
                </span>
              </div>

              {/* Bottom-center Circular Studio Controls */}
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 flex items-center gap-3 px-3 py-2 rounded-full bg-paper/95 backdrop-blur-md border border-line shadow-md">
                <button
                  type="button"
                  onClick={() => setMicOn(!micOn)}
                  aria-label={micOn ? (isVietnamese ? "Tắt tiếng" : "Mute") : (isVietnamese ? "Bật tiếng" : "Unmute")}
                  className={cn(
                    "w-11 h-11 rounded-full flex items-center justify-center transition-all cursor-pointer border",
                    micOn
                      ? "bg-paper-deep hover:bg-accent-soft text-ink border-line"
                      : "studio-btn-live border-transparent text-coral-ink"
                  )}
                >
                  {micOn ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
                </button>

                <button
                  type="button"
                  onClick={() => setCameraOn(!cameraOn)}
                  aria-label={cameraOn ? (isVietnamese ? "Tắt camera" : "Turn off camera") : (isVietnamese ? "Bật camera" : "Turn on camera")}
                  className={cn(
                    "w-11 h-11 rounded-full flex items-center justify-center transition-all cursor-pointer border",
                    cameraOn
                      ? "bg-paper-deep hover:bg-accent-soft text-ink border-line"
                      : "studio-btn-live border-transparent text-coral-ink"
                  )}
                >
                  {cameraOn ? <Video className="w-5 h-5" /> : <VideoOff className="w-5 h-5" />}
                </button>
              </div>
            </div>

            {/* Device & Animated Audio Level Bar */}
            <div className="studio-card rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1">
                <div className="space-y-1">
                  <label
                    htmlFor="lobby-camera-select"
                    className="text-xs font-semibold text-ink-soft flex items-center gap-1.5"
                  >
                    <Camera className="w-3.5 h-3.5 text-accent" />
                    <span>Camera</span>
                  </label>
                  <select
                    id="lobby-camera-select"
                    value={selectedCamera}
                    onChange={(e) => setSelectedCamera(e.target.value)}
                    className="w-full h-9 rounded-xl border border-line bg-paper px-2.5 text-xs text-ink focus-visible:outline-none focus-visible:border-accent cursor-pointer"
                  >
                    <option value="Camera mặc định (HD 720p)">
                      {isVietnamese ? "Camera mặc định (720p)" : "Default Camera (720p)"}
                    </option>
                    <option value="Webcam ngoài USB (1080p)">
                      {isVietnamese ? "Webcam ngoài USB (1080p)" : "External USB Webcam"}
                    </option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="lobby-mic-select"
                    className="text-xs font-semibold text-ink-soft flex items-center gap-1.5"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5 text-accent" />
                    <span>Micro</span>
                  </label>
                  <select
                    id="lobby-mic-select"
                    value={selectedMic}
                    onChange={(e) => setSelectedMic(e.target.value)}
                    className="w-full h-9 rounded-xl border border-line bg-paper px-2.5 text-xs text-ink focus-visible:outline-none focus-visible:border-accent cursor-pointer"
                  >
                    <option value="Micro tích hợp hệ thống">
                      {isVietnamese ? "Micro tích hợp" : "Built-in Microphone"}
                    </option>
                    <option value="Tai nghe Bluetooth">
                      {isVietnamese ? "Tai nghe rời" : "External Headset"}
                    </option>
                  </select>
                </div>
              </div>

              <VoiceSpectrum active={micOn} bands={12} heightClass="h-10" className="w-full sm:w-44 shrink-0" />
            </div>
          </section>

          {/* Right: Join Form Card */}
          <section className="lg:col-span-5">
            <div className="studio-card rounded-2xl p-6 sm:p-8 space-y-6">
              <div className="space-y-1.5">
                <h1 className="text-2xl font-bold text-ink tracking-tight">
                  {isVietnamese ? "Sẵn sàng tham gia?" : "Ready to join?"}
                </h1>
                <p className="text-sm text-ink-soft">
                  {isVietnamese
                    ? "Nhập mã phòng và tên hiển thị của bạn trước khi vào cuộc họp."
                    : "Enter the meeting code and your display name before entering."}
                </p>
              </div>

              {activeMeeting && isBlockedFromAction(meetingId || undefined) && (
                <div className="p-3.5 rounded-xl bg-coral-soft border border-coral/35 space-y-2">
                  <p className="text-xs font-semibold text-ink">
                    {isVietnamese
                      ? `Bạn đang trong phòng họp "${activeMeeting.title}" (${activeMeeting.roomId})`
                      : `You are currently in "${activeMeeting.title}" (${activeMeeting.roomId})`}
                  </p>
                  <Button
                    type="button"
                    size="sm"
                    variant="accent"
                    onClick={() =>
                      router.push(
                        `/meeting/${encodeURIComponent(activeMeeting.roomId)}?title=${encodeURIComponent(
                          activeMeeting.title
                        )}`
                      )
                    }
                    className="h-8 text-xs"
                  >
                    {isVietnamese ? "Quay lại phòng đang họp" : "Return to active room"}
                  </Button>
                </div>
              )}

              <form onSubmit={handleJoin} className="space-y-4">
                <div className="space-y-1.5">
                  <label htmlFor="lobby-room-code" className="text-xs font-semibold text-ink block">
                    {isVietnamese ? "Mã phòng hoặc liên kết" : "Meeting code or link"}
                  </label>
                  <div className="relative">
                    <Hash className="w-4 h-4 text-accent absolute left-3 top-1/2 -translate-y-1/2" />
                    <Input
                      id="lobby-room-code"
                      type="text"
                      value={meetingId}
                      onChange={(e) => {
                        setMeetingId(e.target.value);
                        setError("");
                      }}
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      placeholder="msp-xxx-xxx"
                      required
                      className="pl-9 h-10 font-mono text-sm"
                    />
                  </div>
                  {error && (
                    <p className="text-xs text-danger" role="alert">
                      {error}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="lobby-display-name" className="text-xs font-semibold text-ink block">
                    {isVietnamese ? "Tên hiển thị" : "Display name"}
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-ink-soft absolute left-3 top-1/2 -translate-y-1/2" />
                    <Input
                      id="lobby-display-name"
                      type="text"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder={isVietnamese ? "Nhập tên của bạn" : "Enter your name"}
                      required
                      className="pl-9 h-10"
                    />
                  </div>
                </div>

                <div className="border-t border-b border-line py-3.5 space-y-3">
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-xs font-medium text-ink-soft">
                      {isVietnamese ? "Tắt micro khi vào phòng" : "Join with microphone muted"}
                    </span>
                    <Switch
                      checked={!micOn}
                      onCheckedChange={(val) => setMicOn(!val)}
                      aria-label={isVietnamese ? "Tắt micro khi vào phòng" : "Join muted"}
                    />
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-xs font-medium text-ink-soft">
                      {isVietnamese ? "Tắt camera khi vào phòng" : "Join with camera off"}
                    </span>
                    <Switch
                      checked={!cameraOn}
                      onCheckedChange={(val) => setCameraOn(!val)}
                      aria-label={isVietnamese ? "Tắt camera khi vào phòng" : "Join with camera off"}
                    />
                  </div>
                </div>

                <Button
                  type="submit"
                  variant="accent"
                  size="lg"
                  className="w-full"
                >
                  {isVietnamese ? "Tham gia cuộc họp" : "Join meeting"}
                </Button>
              </form>
            </div>
          </section>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-line bg-paper/80 px-5 sm:px-8 py-3.5">
        <div className="max-w-6xl mx-auto w-full flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-ink-soft">
          <span className="font-medium">MeetSpace · Meeting Studio</span>
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-accent" />
            {isVietnamese ? "Kết nối WebRTC được mã hóa" : "Encrypted WebRTC connection"}
          </span>
        </div>
      </footer>
    </div>
  );
}

export default function JoinPage() {
  return (
    <React.Suspense
      fallback={
        <div className="min-h-screen w-full studio-canvas flex items-center justify-center text-sm text-ink-soft">
          Đang chuẩn bị phòng chờ...
        </div>
      }
    >
      <JoinPageInner />
    </React.Suspense>
  );
}
