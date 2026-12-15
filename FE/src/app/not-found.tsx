import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MeetSpaceLogo } from "@/components/ui/brand-icons";

export default function NotFound() {
  return (
    <div className="min-h-screen w-full bg-canvas text-ink flex flex-col justify-between px-6 py-8">
      <header className="max-w-3xl mx-auto w-full border-b border-line pb-4 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2">
          <MeetSpaceLogo className="w-7 h-7" />
          <span className="text-sm font-semibold">MeetSpace</span>
        </Link>
        <span className="font-mono text-xs text-ink-soft">404</span>
      </header>

      <main className="max-w-3xl mx-auto w-full my-auto py-16 space-y-5">
        <span className="inline-block text-xs font-medium px-2.5 py-1 bg-paper border border-line rounded-full text-ink-soft">
          Không tìm thấy trang
        </span>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-ink">
          Trang hoặc phòng họp này không tồn tại.
        </h1>
        <p className="text-sm text-ink-soft max-w-lg leading-relaxed">
          Đường dẫn có thể đã nhập sai ký tự hoặc cuộc họp trước đó đã kết thúc.
        </p>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <Link href="/">
            <Button variant="accent" className="gap-2">
              <ArrowLeft className="w-4 h-4" />
              <span>Về trang chủ</span>
            </Button>
          </Link>
          <Link href="/meetings">
            <Button variant="outline" className="bg-paper">
              Xem danh sách cuộc họp
            </Button>
          </Link>
        </div>
      </main>

      <footer className="max-w-3xl mx-auto w-full border-t border-line pt-4 text-xs text-ink-soft">
        © 2026 MeetSpace
      </footer>
    </div>
  );
}
