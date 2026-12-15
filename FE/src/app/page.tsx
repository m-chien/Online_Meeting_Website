import Link from "next/link";
import {
  Calendar,
  CheckCircle2,
  DoorOpen,
  Lock,
  Mic,
  MonitorUp,
  PhoneOff,
  Plus,
  ShieldCheck,
  Users,
  Video,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { MeetSpaceLogo, VoiceWaveBars } from "@/components/ui/brand-icons";
import { VoiceSpectrum } from "@/components/studio/voice-spectrum";

export default function HomePage() {
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/+$/, "");

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "MeetSpace",
    applicationCategory: "CommunicationApplication",
    operatingSystem: "All",
    url: siteUrl,
    inLanguage: "vi",
    description:
      "Không gian phòng họp trực tuyến tinh gọn — sơ đồ bàn họp trực quan, video HD WebRTC, lịch họp và bản ghi đám mây ngay trên trình duyệt.",
  };

  return (
    <div className="min-h-screen flex flex-col studio-canvas text-ink">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Sticky Header */}
      <header className="sticky top-0 z-20 bg-paper/88 backdrop-blur-md border-b border-line">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5">
            <MeetSpaceLogo className="w-8 h-8" />
            <div>
              <span className="text-[15px] font-bold tracking-tight text-ink block leading-none">
                MeetSpace
              </span>
              <span className="text-[10px] font-mono font-semibold text-accent uppercase tracking-wider block mt-0.5">
                Meeting Studio
              </span>
            </div>
          </Link>

          <nav className="flex items-center gap-2 sm:gap-5 text-sm font-medium text-ink-soft">
            <Link
              href="/meetings"
              className="hidden md:inline-block hover:text-accent transition-colors"
            >
              Phòng họp
            </Link>
            <Link
              href="/join"
              className="hidden sm:inline-block hover:text-accent transition-colors"
            >
              Tham gia bằng mã
            </Link>
            <Link href="/login">
              <Button variant="ghost" size="sm" className="text-sm">
                Đăng nhập
              </Button>
            </Link>
            <Link href="/meetings">
              <Button variant="accent" size="sm" className="text-sm px-4">
                Mở phòng họp
              </Button>
            </Link>
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1">
        <section className="max-w-6xl mx-auto px-5 sm:px-8 py-14 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left Copy & CTAs */}
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-accent-soft border border-accent/20 text-xs font-semibold text-accent">
                <span className="w-2 h-2 rounded-full bg-coral tally-live animate-led-breathe" />
                <span>MEETING STUDIO · WEBRTC HD · DTLS-SRTP</span>
              </div>

              <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-ink leading-[1.1]">
                Mở cửa phòng họp, trò chuyện{" "}
                <span className="text-accent">tự nhiên</span> và tập trung.
              </h1>

              <p className="text-base text-ink-soft max-w-lg leading-relaxed">
                Không gian họp trực tuyến trực quan với sơ đồ bàn họp, thước giờ trong ngày và biển trạng thái từng phòng — gửi một đường dẫn duy nhất để gọi video HD, chia sẻ màn hình và lưu bản ghi ngay trên trình duyệt.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link href="/meetings">
                  <Button variant="accent" size="lg" className="gap-2 px-6">
                    <DoorOpen className="w-4 h-4" />
                    <span>Vào không gian họp</span>
                  </Button>
                </Link>
                <Link href="/join">
                  <Button variant="outline" size="lg" className="bg-paper px-5">
                    Kiểm tra thiết bị & tham gia
                  </Button>
                </Link>
              </div>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2.5 pt-2 text-xs font-medium text-ink-soft">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-accent" />
                  Chạy thẳng trên trình duyệt
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-accent" />
                  Âm thanh rõ & mã hóa DTLS
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-coral" />
                  Ghi hình đám mây 1 chạm
                </span>
              </div>
            </div>

            {/* Right Architectural Conference Room Showcase */}
            <div className="lg:col-span-6 relative">
              <div className="relative rounded-2xl studio-stage overflow-hidden text-ink">
                {/* Top Room Doorplate Bar */}
                <div className="px-5 py-3.5 border-b border-line flex items-center justify-between text-xs bg-paper-deep/55">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-coral-soft border border-coral/30 text-[#A34B42] dark:text-[#E59990] font-bold text-[11px]">
                      <span className="w-1.5 h-1.5 rounded-full bg-coral tally-live animate-led-breathe" />
                      ĐANG HỌP
                    </span>
                    <span className="font-bold truncate text-ink">Rà soát thiết kế · Phòng 01</span>
                  </div>
                  <span className="font-mono text-[11px] text-ink-soft bg-paper border border-line px-2.5 py-0.5 rounded-full tabular-nums font-semibold">
                    MSP-204 · 24:18
                  </span>
                </div>

                {/* Conference Table Blueprint + Active Speakers Split */}
                <div className="p-5 grid grid-cols-1 sm:grid-cols-12 gap-5 items-center">
                  {/* Mini Architectural 4-Seat Table Preview */}
                  <div className="sm:col-span-5 rounded-xl bg-paper-deep/75 border border-line p-4 relative overflow-hidden flex flex-col items-center justify-center gap-2.5">
                    <div className="studio-blueprint-grid absolute inset-0 pointer-events-none opacity-75" />
                    <div className="relative z-10 flex items-center gap-5">
                      <span className="w-8 h-8 rounded-full bg-coral text-coral-ink text-[11px] font-bold flex items-center justify-center border-2 border-paper animate-seat-pulse">
                        MA
                      </span>
                      <span className="w-8 h-8 rounded-full bg-accent text-accent-ink text-[11px] font-bold flex items-center justify-center border-2 border-paper">
                        TH
                      </span>
                    </div>
                    <div className="relative z-10 w-32 h-11 rounded-2xl room-table-surface flex flex-col items-center justify-center">
                      <span className="font-mono text-[10px] font-bold text-ink">PHÒNG 01</span>
                      <span className="text-[9px] text-ink-soft">3/4 ghế đang ngồi</span>
                    </div>
                    <div className="relative z-10 flex items-center gap-5">
                      <span className="w-8 h-8 rounded-full bg-paper text-ink text-[11px] font-bold flex items-center justify-center border-2 border-accent/40">
                        LN
                      </span>
                      <span className="w-8 h-8 rounded-full border border-dashed border-ink/30 bg-paper/75 text-ink-soft flex items-center justify-center">
                        <Plus className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </div>

                  {/* Active Speakers + Live WebRTC Audio Spectrum */}
                  <div className="sm:col-span-7 space-y-3">
                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="p-3 rounded-xl bg-accent-soft/70 border border-accent/20 space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="w-7 h-7 rounded-full bg-accent text-accent-ink text-[10px] font-bold flex items-center justify-center">
                            MA
                          </span>
                          <VoiceWaveBars className="h-3" barClassName="bg-accent" />
                        </div>
                        <p className="text-xs font-semibold truncate text-ink">Minh Anh</p>
                      </div>

                      <div className="p-3 rounded-xl bg-paper-deep/75 border border-line space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="w-7 h-7 rounded-full bg-coral text-coral-ink text-[10px] font-bold flex items-center justify-center">
                            TH
                          </span>
                          <span className="w-2 h-2 rounded-full bg-moss" />
                        </div>
                        <p className="text-xs font-semibold truncate text-ink">Tuấn Hưng</p>
                      </div>
                    </div>

                    <VoiceSpectrum active={true} bands={14} heightClass="h-12" />
                  </div>
                </div>

                {/* Bottom Call Control Bar */}
                <div className="px-5 py-3.5 border-t border-line bg-paper-deep/45 flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-[11px] text-accent font-semibold">
                    <Lock className="w-3.5 h-3.5" />
                    DTLS-SRTP
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="w-8 h-8 rounded-full bg-paper border border-line flex items-center justify-center text-ink-soft">
                      <Mic className="w-3.5 h-3.5" />
                    </span>
                    <span className="w-8 h-8 rounded-full bg-paper border border-line flex items-center justify-center text-ink-soft">
                      <Video className="w-3.5 h-3.5" />
                    </span>
                    <span className="w-8 h-8 rounded-full bg-accent text-accent-ink flex items-center justify-center">
                      <MonitorUp className="w-3.5 h-3.5" />
                    </span>
                    <span className="px-3.5 h-8 rounded-full studio-btn-live flex items-center justify-center text-coral-ink">
                      <PhoneOff className="w-3.5 h-3.5" />
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-[11px] text-ink-soft font-mono font-semibold">
                    <Users className="w-3.5 h-3.5 text-accent" />
                    4
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Capabilities Deck (Strict 2-Pigment Editorial Cards) */}
        <section className="border-t border-line bg-paper">
          <div className="max-w-6xl mx-auto px-5 sm:px-8 py-14">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              <div className="studio-card studio-card-hover rounded-2xl p-5 space-y-3">
                <div className="w-10 h-10 rounded-xl bg-accent-soft text-accent flex items-center justify-center">
                  <DoorOpen className="w-5 h-5" />
                </div>
                <h2 className="text-sm font-bold text-ink">Sơ đồ phòng họp trực quan</h2>
                <p className="text-xs text-ink-soft leading-relaxed">
                  Xem nhanh ai đang ngồi trong phòng, trạng thái biển cửa và lịch họp cả ngày trên thước giờ 24h.
                </p>
              </div>

              <div className="studio-card studio-card-hover rounded-2xl p-5 space-y-3">
                <div className="w-10 h-10 rounded-xl bg-coral-soft text-[#A34B42] dark:text-[#E59990] flex items-center justify-center">
                  <Video className="w-5 h-5" />
                </div>
                <h2 className="text-sm font-bold text-ink">Âm thanh & Video HD thực</h2>
                <p className="text-xs text-ink-soft leading-relaxed">
                  Kết nối WebRTC trực tiếp, chia sẻ màn hình sắc nét, giơ tay và ghi hình đám mây.
                </p>
              </div>

              <div className="studio-card studio-card-hover rounded-2xl p-5 space-y-3">
                <div className="w-10 h-10 rounded-xl bg-paper-deep text-ink flex items-center justify-center">
                  <Calendar className="w-5 h-5" />
                </div>
                <h2 className="text-sm font-bold text-ink">Lên lịch & gửi mời Gmail</h2>
                <p className="text-xs text-ink-soft leading-relaxed">
                  Quản lý lịch hẹn theo tháng, tuần, ngày và gửi thư mời trực tiếp tới hộp thư thành viên.
                </p>
              </div>

              <div className="studio-card studio-card-hover rounded-2xl p-5 space-y-3">
                <div className="w-10 h-10 rounded-xl bg-accent-soft text-accent flex items-center justify-center">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <h2 className="text-sm font-bold text-ink">Phòng chờ & kiểm soát host</h2>
                <p className="text-xs text-ink-soft leading-relaxed">
                  Khóa phòng, duyệt khách, tắt tiếng đồng loạt và đồng bộ danh bạ bạn bè.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-line bg-paper">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-ink-soft">
          <span>© 2026 MeetSpace · Meeting Studio</span>
          <div className="flex items-center gap-5 font-medium">
            <Link href="/terms" className="hover:text-accent transition-colors">
              Điều khoản
            </Link>
            <Link href="/privacy" className="hover:text-accent transition-colors">
              Quyền riêng tư
            </Link>
            <Link href="/contact" className="hover:text-accent transition-colors">
              Liên hệ
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
