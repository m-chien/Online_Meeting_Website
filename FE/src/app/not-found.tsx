import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="min-h-screen w-full bg-paper bg-paper-grain text-ink flex flex-col justify-between px-6 py-10">
      <header className="max-w-3xl mx-auto w-full border-b border-line pb-4 flex items-center justify-between">
        <span className="font-editorial text-lg font-medium">MeetSpace</span>
        <span className="font-mono text-[11px] uppercase tracking-wider text-ink-soft">
          MÃ 404 · KHÔNG TÌM THẤY
        </span>
      </header>

      <main className="max-w-3xl mx-auto w-full my-auto py-16 space-y-6">
        <span className="inline-block font-mono text-[11px] uppercase tracking-widest px-2.5 py-1 bg-paper-deep border border-line rounded-sm text-ink-soft">
          CHUYẾN KHÔNG TỒN TẠI
        </span>
        <h1 className="font-editorial text-[clamp(2.25rem,5vw,3.75rem)] font-medium leading-[1.1] tracking-[-0.02em] text-ink">
          Phòng này <em className="italic text-accent font-normal">không tồn tại</em>, hoặc đã được dọn rồi.
        </h1>
        <p className="text-sm text-ink-soft max-w-lg leading-relaxed">
          Đường dẫn bạn mở có thể đã gõ nhầm ký tự hoặc chuyến họp trước đó đã kết thúc và dọn khỏi bảng giờ.
        </p>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <Link href="/">
            <Button variant="accent" className="gap-2 text-xs h-10 px-5">
              <ArrowLeft className="w-4 h-4" strokeWidth={1.5} />
              <span>Về trang chủ</span>
            </Button>
          </Link>
          <Link href="/meetings">
            <Button variant="outline" className="text-xs h-10 px-5">
              Xem bảng giờ họp
            </Button>
          </Link>
        </div>
      </main>

      <footer className="max-w-3xl mx-auto w-full border-t border-line pt-4 font-mono text-[11px] uppercase tracking-wider text-ink-soft">
        MeetSpace · Phòng họp trực tuyến
      </footer>
    </div>
  );
}
