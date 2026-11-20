import Link from "next/link";
import { ArrowRight, Calendar, Mic, ShieldCheck, Video } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MeetSpaceLogo } from "@/components/ui/brand-icons";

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
    description: "Phòng họp trực tuyến ấm áp, gọn gàng, vào phòng là nói chuyện tự nhiên.",
  };

  return (
    <div className="min-h-screen flex flex-col justify-between bg-paper bg-paper-grain text-ink">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Top Hairline Masthead */}
      <header className="border-b border-line px-6 md:px-12 py-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5">
            <MeetSpaceLogo className="w-8 h-8" />
            <span className="font-editorial text-xl font-medium tracking-tight text-ink">
              MeetSpace
            </span>
          </Link>

          <nav className="flex items-center gap-5 text-xs font-medium text-ink-soft">
            <Link href="/meetings" className="hover:text-ink transition-colors">
              Bảng giờ họp
            </Link>
            <Link href="/join" className="hover:text-ink transition-colors">
              Kiểm tra thiết bị
            </Link>
            <Link href="/login" className="hover:text-ink transition-colors hidden sm:inline">
              Đăng nhập
            </Link>
            <Link href="/meetings">
              <Button variant="accent" size="sm" className="text-xs px-4">
                Vào nhà ga họp
              </Button>
            </Link>
          </nav>
        </div>
      </header>

      {/* Asymmetric Editorial Hero */}
      <main className="max-w-6xl mx-auto w-full px-6 md:px-12 py-14 md:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          {/* Left 7 cols */}
          <div className="lg:col-span-7 space-y-6">
            <span className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-widest text-ink-soft border border-line bg-paper-deep px-2.5 py-1 rounded-sm">
              <span className="w-2 h-2 rounded-full bg-moss" />
              <span>KHÔNG GIAN HỌP TRỰC TUYẾN · WEBRTC</span>
            </span>

            <h1 className="font-editorial text-[clamp(2.75rem,5.8vw,5rem)] font-medium leading-[1.06] tracking-[-0.025em] text-ink">
              Phòng họp đủ <em className="italic text-accent font-normal">tĩnh lặng</em> để nghe nhau nói.
            </h1>

            <p className="text-base text-ink-soft max-w-xl leading-relaxed">
              Gửi mã chuyến là lên tàu ngay — không phông nền rối mắt, không cài app nặng máy. Thiết kế theo tinh thần tờ giấy ấm để cuộc trò chuyện luôn giữ nhịp tự nhiên.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <Link href="/meetings">
                <Button variant="accent" size="lg" className="gap-2 text-sm shadow-hard hard-press">
                  <span>Mở bảng giờ họp</span>
                  <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
                </Button>
              </Link>
              <Link href="/join">
                <Button variant="outline" size="lg" className="text-sm shadow-hard-sm hard-press-sm">
                  Thử camera & mic trước
                </Button>
              </Link>
            </div>
          </div>

          {/* Right 5 cols: Editorial Station Sample Ticket */}
          <aside className="lg:col-span-5">
            <div className="bg-paper border border-ink rounded-sm shadow-hard p-6 space-y-5">
              <div className="flex items-center justify-between border-b border-line pb-3">
                <span className="font-mono text-[11px] uppercase tracking-wider text-ink-soft">
                  CHUYẾN MẪU · SÂN GA 01
                </span>
                <span className="font-mono text-[11px] uppercase tracking-wider px-2 py-0.5 bg-accent text-accent-ink border border-ink rounded-sm">
                  SẴN SÀNG
                </span>
              </div>

              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <Video className="w-4 h-4 text-accent mt-0.5 shrink-0" strokeWidth={1.5} />
                  <div>
                    <h2 className="text-sm font-semibold text-ink">Truyền hình & âm thanh trực tiếp</h2>
                    <p className="text-xs text-ink-soft mt-0.5">
                      Kết nối WebRTC độ trễ thấp, chia sẻ màn hình sắc nét và phòng chờ duyệt khách.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 border-t border-line pt-4">
                  <Mic className="w-4 h-4 text-ink mt-0.5 shrink-0" strokeWidth={1.5} />
                  <div>
                    <h2 className="text-sm font-semibold text-ink">Kiểm tra thiết bị trước khi vào</h2>
                    <p className="text-xs text-ink-soft mt-0.5">
                      Xem trước khung hình và vạch âm lượng micro ở sảnh chờ trước khi mở tiếng.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 border-t border-line pt-4">
                  <Calendar className="w-4 h-4 text-ink mt-0.5 shrink-0" strokeWidth={1.5} />
                  <div>
                    <h2 className="text-sm font-semibold text-ink">Lên lịch & theo dõi theo bảng giờ</h2>
                    <p className="text-xs text-ink-soft mt-0.5">
                      Quản lý các buổi họp sắp khởi hành, ghi chú trò chuyện và danh bạ đồng đội.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 border-t border-line pt-4">
                  <ShieldCheck className="w-4 h-4 text-moss mt-0.5 shrink-0" strokeWidth={1.5} />
                  <div>
                    <h2 className="text-sm font-semibold text-ink">Mã hóa DTLS-SRTP</h2>
                    <p className="text-xs text-ink-soft mt-0.5">
                      Dữ liệu phòng và luồng media truyền thẳng giữa người tham gia.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </main>

      {/* Hairline Footer */}
      <footer className="border-t border-line px-6 md:px-12 py-5">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 font-mono text-[11px] uppercase tracking-wider text-ink-soft">
          <span>MeetSpace · Không gian họp trực tuyến</span>
          <div className="flex items-center gap-5">
            <Link href="/terms" className="hover:text-ink transition-colors">
              Điều khoản
            </Link>
            <Link href="/privacy" className="hover:text-ink transition-colors">
              Quyền riêng tư
            </Link>
            <Link href="/contact" className="hover:text-ink transition-colors">
              Liên hệ
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
