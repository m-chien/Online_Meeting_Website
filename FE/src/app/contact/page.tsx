import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft, Mail } from "lucide-react";

export const metadata: Metadata = {
  title: "Liên hệ",
  description: "Thông tin liên hệ và hỗ trợ kỹ thuật MeetSpace.",
};

export default function ContactPage() {
  return (
    <div className="min-h-screen bg-canvas text-ink px-6 py-10">
      <div className="max-w-3xl mx-auto space-y-8">
        <header className="pb-4 border-b border-line flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-medium text-ink-soft hover:text-ink transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Về trang chủ</span>
          </Link>
          <span className="text-xs text-ink-soft">Liên hệ</span>
        </header>

        <section className="space-y-5">
          <h1 className="text-3xl font-bold tracking-tight text-ink">
            Liên hệ & hỗ trợ
          </h1>
          <p className="text-sm text-ink-soft leading-relaxed">
            Nếu bạn gặp lỗi kết nối camera/micro hoặc muốn góp ý trải nghiệm phòng họp, hãy gửi thông tin cho chúng tôi.
          </p>

          <div className="bg-paper border border-line rounded-xl p-6 space-y-2.5">
            <div className="flex items-center gap-2.5 text-sm font-semibold text-ink">
              <Mail className="w-4 h-4 text-accent" />
              <span>support@meetspace.example</span>
            </div>
            <p className="text-xs text-ink-soft">
              Thời gian phản hồi: Thứ 2 – Thứ 6, 09:00 – 18:00 (GMT+7)
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
