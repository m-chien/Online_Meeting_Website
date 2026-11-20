"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  ArrowRight,
  ArrowLeft,
  Ticket,
  Camera,
  SlidersHorizontal,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { useLanguage } from "@/lib/i18n";
import { cn, normalizeRoomCode } from "@/lib/utils";

const MIC_BAR_HEIGHTS = [
  25, 45, 70, 50, 85, 60, 40, 90, 75, 55, 95, 65, 45, 80,
  70, 50, 85, 60, 40, 75, 55, 45, 65, 35, 50, 30, 40, 22,
];

function JoinPageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialRoom = searchParams.get("room") || "msp-sprint-sync";
  const { isVietnamese } = useLanguage();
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
          ? "Chưa có mã phòng. Bạn nhập mã hoặc dán đường dẫn giúp mình nhé."
          : "Please provide a valid Meeting ID or link."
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
    <div className="min-h-screen w-full bg-paper bg-paper-grain text-ink flex flex-col justify-between">
      {/* Editorial Top Masthead */}
      <header className="border-b border-line px-5 sm:px-10 py-4">
        <div className="max-w-6xl mx-auto w-full flex items-center justify-between gap-4">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 text-xs font-medium text-ink-soft hover:text-ink transition-colors editorial-focus rounded-sm py-1"
          >
            <ArrowLeft className="w-4 h-4" strokeWidth={1.5} />
            <span>{isVietnamese ? "Về trang chính" : "Back to home"}</span>
          </Link>

          <div className="flex items-center gap-3">
            <span className="font-editorial text-lg font-medium tracking-tight text-ink">
              MeetSpace
            </span>
            <span className="h-3.5 w-px bg-line hidden sm:block" aria-hidden="true" />
            <span className="font-mono text-[11px] uppercase tracking-wider text-ink-soft hidden sm:block">
              {isVietnamese ? "Sảnh chờ thiết bị" : "Pre-join Check"}
            </span>
          </div>
        </div>
      </header>

      {/* Main Asymmetric 7 / 5 Grid */}
      <main className="max-w-6xl mx-auto w-full px-5 sm:px-10 py-8 lg:py-12 my-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          {/* LEFT (7 cols): Camera Frame + Mic Ruler Bar */}
          <section className="lg:col-span-7 space-y-0" aria-label={isVietnamese ? "Kiểm tra camera và micro" : "Camera and microphone preview"}>
            {/* Framed Camera Preview */}
            <div className="relative w-full aspect-video rounded-sm border border-ink bg-room shadow-hard overflow-hidden flex items-center justify-center">
              {cameraOn ? (
                <div className="flex flex-col items-center justify-center text-center px-6 space-y-3">
                  <div className="w-20 h-20 rounded-full border border-room-soft bg-room-soft flex items-center justify-center font-editorial text-2xl text-paper">
                    {(displayName.trim() || "B").slice(0, 2).toUpperCase()}
                  </div>
                  <div className="space-y-1">
                    <p className="font-editorial text-lg text-paper">
                      {displayName.trim() || (isVietnamese ? "Bạn" : "You")}
                    </p>
                    <p className="font-mono text-[11px] uppercase tracking-wider text-paper/60">
                      {isVietnamese
                        ? "Camera sẽ bật ngay khi bạn vào phòng"
                        : "Camera will start when you join"}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center text-center px-6 max-w-sm space-y-2.5">
                  <div className="w-11 h-11 rounded-sm border border-room-soft bg-room-soft/60 flex items-center justify-center text-paper/70">
                    <VideoOff className="w-5 h-5" strokeWidth={1.5} />
                  </div>
                  <p className="font-editorial text-lg text-paper">
                    {isVietnamese ? "Camera đang tạm tắt" : "Camera is off"}
                  </p>
                  <p className="text-xs text-paper/65 leading-relaxed">
                    {isVietnamese
                      ? "Chưa thấy camera. Bạn kiểm tra quyền truy cập trong trình duyệt hoặc bật lại ở bên dưới giúp mình nhé."
                      : "No camera feed shown. Check browser permissions or turn it back on below."}
                  </p>
                </div>
              )}

              {/* Top-left LED Status Strip */}
              <div className="absolute top-3 left-3 flex items-center gap-3.5 bg-room/85 border border-room-soft px-3 py-1.5 rounded-sm">
                <div className="flex items-center gap-2">
                  <span
                    className={cn(
                      "w-2 h-2 rounded-full shrink-0",
                      micOn ? "bg-moss" : "bg-danger"
                    )}
                    aria-hidden="true"
                  />
                  <span className="font-mono text-[11px] uppercase tracking-wider text-paper/90">
                    {micOn ? (isVietnamese ? "Mic bật" : "Mic on") : (isVietnamese ? "Mic tắt" : "Mic off")}
                  </span>
                </div>

                <span className="w-px h-3 bg-room-soft" aria-hidden="true" />

                <div className="flex items-center gap-2">
                  <span
                    className={cn(
                      "w-2 h-2 rounded-full shrink-0",
                      cameraOn ? "bg-moss" : "bg-danger"
                    )}
                    aria-hidden="true"
                  />
                  <span className="font-mono text-[11px] uppercase tracking-wider text-paper/90">
                    {cameraOn ? (isVietnamese ? "Cam bật" : "Cam on") : (isVietnamese ? "Cam tắt" : "Cam off")}
                  </span>
                </div>
              </div>

              {/* Bottom-left Name Tag inside Camera */}
              <div className="absolute bottom-3 left-3 bg-room/85 border border-room-soft px-2.5 py-1 rounded-sm">
                <span className="font-mono text-[11px] uppercase tracking-wider text-paper">
                  {displayName.trim() || (isVietnamese ? "Khách" : "Guest")}
                </span>
              </div>
            </div>

            {/* Attached Hardware Control & Hairline Mic Check Bar */}
            <div className="border-x border-b border-line bg-paper-deep/65 rounded-b-sm p-4 sm:p-5 space-y-4 mt-1">
              {/* Toggle Controls Row */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setMicOn(!micOn)}
                    aria-label={micOn ? (isVietnamese ? "Tắt tiếng" : "Mute") : (isVietnamese ? "Bật tiếng" : "Unmute")}
                    className={cn(
                      "inline-flex items-center gap-2.5 px-3.5 py-2 rounded-sm border border-ink text-xs font-medium shadow-hard-sm hard-press-sm cursor-pointer editorial-focus",
                      micOn ? "bg-paper text-ink" : "bg-danger text-accent-ink"
                    )}
                  >
                    <span
                      className={cn(
                        "w-2 h-2 rounded-full shrink-0",
                        micOn ? "bg-moss" : "bg-accent-ink"
                      )}
                      aria-hidden="true"
                    />
                    {micOn ? (
                      <Mic className="w-4 h-4" strokeWidth={1.5} />
                    ) : (
                      <MicOff className="w-4 h-4" strokeWidth={1.5} />
                    )}
                    <span>
                      {micOn
                        ? isVietnamese ? "Tắt tiếng" : "Mute"
                        : isVietnamese ? "Bật tiếng" : "Unmute"}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setCameraOn(!cameraOn)}
                    aria-label={cameraOn ? (isVietnamese ? "Tắt hình" : "Stop video") : (isVietnamese ? "Bật hình" : "Start video")}
                    className={cn(
                      "inline-flex items-center gap-2.5 px-3.5 py-2 rounded-sm border border-ink text-xs font-medium shadow-hard-sm hard-press-sm cursor-pointer editorial-focus",
                      cameraOn ? "bg-paper text-ink" : "bg-danger text-accent-ink"
                    )}
                  >
                    <span
                      className={cn(
                        "w-2 h-2 rounded-full shrink-0",
                        cameraOn ? "bg-moss" : "bg-accent-ink"
                      )}
                      aria-hidden="true"
                    />
                    {cameraOn ? (
                      <Video className="w-4 h-4" strokeWidth={1.5} />
                    ) : (
                      <VideoOff className="w-4 h-4" strokeWidth={1.5} />
                    )}
                    <span>
                      {cameraOn
                        ? isVietnamese ? "Tắt camera" : "Camera off"
                        : isVietnamese ? "Bật camera" : "Camera on"}
                    </span>
                  </button>
                </div>

                <span className="font-mono text-[11px] uppercase tracking-wider text-ink-soft">
                  {isVietnamese ? "Độ phân giải 720p" : "720p Preview"}
                </span>
              </div>

              {/* Hairline Ruled Mic Check Meter */}
              <div className="pt-3 border-t border-line flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span
                    className={cn(
                      "w-2 h-2 rounded-full shrink-0",
                      micOn ? "bg-moss" : "bg-danger"
                    )}
                    aria-hidden="true"
                  />
                  <span className="font-mono text-[11px] uppercase tracking-wider text-ink-soft">
                    {isVietnamese ? "Kiểm tra micro" : "Mic check"} —{" "}
                    <strong className="text-ink font-medium">
                      {micOn
                        ? isVietnamese ? "Đang thu" : "Listening"
                        : isVietnamese ? "Đã tắt" : "Muted"}
                    </strong>
                  </span>
                </div>

                {/* Thin Hairline Vertical Bars (no rounded progress bar) */}
                <div
                  className="flex items-end gap-[5px] h-5 border-b border-line pb-0.5"
                  aria-hidden="true"
                >
                  {MIC_BAR_HEIGHTS.map((heightPct, idx) => (
                    <span
                      key={idx}
                      className={cn(
                        "w-[2px] transition-colors",
                        micOn
                          ? idx < 18
                            ? "bg-moss animate-mic-tick"
                            : "bg-accent animate-mic-tick"
                          : "bg-line"
                      )}
                      style={{
                        height: micOn ? `${Math.round((heightPct / 100) * 18)}px` : "3px",
                        animationDelay: micOn ? `${(idx % 7) * 110}ms` : undefined,
                      }}
                    />
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* RIGHT (5 cols): Editorial Heading, Ticket Room Code & Paper Form */}
          <section className="lg:col-span-5 space-y-6">
            <div className="space-y-3">
              <p className="font-mono text-xs uppercase tracking-wider text-ink-soft">
                {isVietnamese ? "Bước chuẩn bị cuối" : "Ready to step in"}
              </p>
              <h1 className="font-editorial text-3xl sm:text-4xl lg:text-[42px] font-medium text-ink">
                {isVietnamese ? (
                  <>
                    Sắp vào <em className="italic text-accent font-normal">phòng họp</em> rồi.
                  </>
                ) : (
                  <>
                    Almost inside the <em className="italic text-accent font-normal">room</em>.
                  </>
                )}
              </h1>
              <p className="text-sm text-ink-soft leading-relaxed">
                {isVietnamese
                  ? "Kiểm tra nhanh khung hình, âm lượng và ghi tên của bạn trước khi bước vào cùng mọi người."
                  : "Check your frame, microphone, and enter your name before joining the conversation."}
              </p>
            </div>

            <form onSubmit={handleJoin} className="space-y-6">
              {/* Dashed Ticket-Style Room Code Box */}
              <div className="border border-dashed border-ink/55 bg-paper-deep/55 rounded-sm p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="lobby-room-code"
                    className="font-mono text-[11px] uppercase tracking-wider text-ink-soft"
                  >
                    {isVietnamese ? "Mã phòng • Vé vào cửa" : "Room Code • Entry Pass"}
                  </label>
                  <Ticket className="w-4 h-4 text-accent" strokeWidth={1.5} />
                </div>
                <input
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
                  placeholder={isVietnamese ? "msp-sprint-sync" : "msp-sprint-sync"}
                  required
                  className="w-full bg-transparent border-0 border-b border-line pb-1.5 font-mono text-sm uppercase tracking-wider text-ink placeholder:text-ink-soft/45 focus-visible:outline-none focus-visible:border-accent transition-colors"
                />
                {error && (
                  <p className="text-xs text-danger pt-1" role="alert">
                    {error}
                  </p>
                )}
              </div>

              {/* Paper-Form Underline Display Name */}
              <div>
                <label
                  htmlFor="lobby-display-name"
                  className="font-mono text-[11px] uppercase tracking-wider text-ink-soft block mb-1"
                >
                  {isVietnamese ? "Tên hiển thị của bạn" : "Your display name"}
                </label>
                <input
                  id="lobby-display-name"
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder={isVietnamese ? "Nhập tên của bạn..." : "Your name..."}
                  required
                  className="w-full bg-transparent border-0 border-b border-ink rounded-none px-0 py-2 text-base font-medium text-ink placeholder:text-ink-soft/45 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent focus-visible:border-accent transition-colors"
                />
              </div>

              {/* Device Selectors (Clean 1px underline style) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                <div>
                  <label
                    htmlFor="lobby-camera-select"
                    className="font-mono text-[11px] uppercase tracking-wider text-ink-soft flex items-center gap-1.5 mb-1"
                  >
                    <Camera className="w-3.5 h-3.5" strokeWidth={1.5} />
                    <span>Camera</span>
                  </label>
                  <select
                    id="lobby-camera-select"
                    value={selectedCamera}
                    onChange={(e) => setSelectedCamera(e.target.value)}
                    className="w-full bg-transparent border-0 border-b border-line py-1.5 text-xs text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent focus-visible:border-ink cursor-pointer"
                  >
                    <option value="Camera mặc định (HD 720p)">
                      {isVietnamese ? "Camera mặc định (720p)" : "Default Camera (720p)"}
                    </option>
                    <option value="Webcam ngoài USB (1080p)">
                      {isVietnamese ? "Webcam ngoài USB (1080p)" : "External USB Webcam"}
                    </option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="lobby-mic-select"
                    className="font-mono text-[11px] uppercase tracking-wider text-ink-soft flex items-center gap-1.5 mb-1"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" strokeWidth={1.5} />
                    <span>Micro</span>
                  </label>
                  <select
                    id="lobby-mic-select"
                    value={selectedMic}
                    onChange={(e) => setSelectedMic(e.target.value)}
                    className="w-full bg-transparent border-0 border-b border-line py-1.5 text-xs text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent focus-visible:border-ink cursor-pointer"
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

              {/* Quiet Entry Preferences separated by 1px line */}
              <div className="border-t border-b border-line py-3.5 space-y-3">
                <div className="flex items-center justify-between gap-4">
                  <span className="text-xs text-ink-soft">
                    {isVietnamese ? "Vào phòng với micro đang tắt" : "Enter with microphone muted"}
                  </span>
                  <Switch
                    checked={!micOn}
                    onCheckedChange={(val) => setMicOn(!val)}
                    aria-label={isVietnamese ? "Vào phòng với micro đang tắt" : "Join muted"}
                  />
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-xs text-ink-soft">
                    {isVietnamese ? "Vào phòng với camera đang tắt" : "Enter with camera off"}
                  </span>
                  <Switch
                    checked={!cameraOn}
                    onCheckedChange={(val) => setCameraOn(!val)}
                    aria-label={isVietnamese ? "Vào phòng với camera đang tắt" : "Join with camera off"}
                  />
                </div>
              </div>

              {/* Primary CTA Button (Accent + Hard Shadow) */}
              <Button
                type="submit"
                className="w-full h-12 justify-between px-5 text-sm font-medium shadow-hard hard-press"
              >
                <span>{isVietnamese ? "Vào phòng" : "Join room"}</span>
                <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
              </Button>
            </form>
          </section>
        </div>
      </main>

      {/* Editorial Hairline Footer */}
      <footer className="border-t border-line px-5 sm:px-10 py-3.5">
        <div className="max-w-6xl mx-auto w-full flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-wider text-ink-soft">
          <span>MeetSpace — {isVietnamese ? "Không gian họp trực tuyến" : "Online Meeting Space"}</span>
          <span>{isVietnamese ? "Kết nối WebRTC bảo mật" : "Encrypted WebRTC"}</span>
        </div>
      </footer>
    </div>
  );
}

export default function JoinPage() {
  return (
    <React.Suspense
      fallback={
        <div className="min-h-screen w-full bg-paper flex items-center justify-center font-mono text-xs text-ink-soft uppercase tracking-wider">
          Đang chuẩn bị phòng chờ...
        </div>
      }
    >
      <JoinPageInner />
    </React.Suspense>
  );
}
