import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft, Mail } from "lucide-react";

export const metadata: Metadata = {
  title: "Liên hệ",
  description: "Thông tin liên hệ và hỗ trợ kỹ thuật MeetSpace.",
};

export default function ContactPage() {
  return (
    <div className="min-h-screen bg-paper bg-paper-grain text-ink px-6 py-10">
      <div className="max-w-3xl mx-auto space-y-8">
        <header className="pb-4 border-b border-line flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs text-ink-soft hover:text-ink transition-colors"
          >
            <ArrowLeft className="w-4 h-4" strokeWidth={1.5} />
            <span>Về trang chủ</span>
          </Link>
          <span className="font-mono text-[11px] uppercase tracking-wider text-ink-soft">
            LIÊN HỆ · BẢN MẪU
          </span>
        </header>

        <section className="space-y-5">
          <div className="p-3 bg-paper-deep border border-line rounded-sm text-xs text-ink-soft">
            <strong className="text-ink">Ghi chú:</strong> Vui lòng thay địa chỉ email và kênh phản hồi bằng thông tin chính thức của bạn.
          </div>

          <h1 className="font-editorial text-4xl font-medium text-ink">
            Liên hệ & hỗ trợ
          </h1>
          <p className="text-sm text-ink-soft leading-relaxed">
            Nếu bạn gặp lỗi kết nối camera/micro hoặc muốn góp ý trải nghiệm phòng họp, hãy gửi thông tin cho chúng tôi.
          </p>

          <div className="bg-paper border border-ink rounded-sm shadow-hard p-6 space-y-3">
            <div className="flex items-center gap-2.5 text-sm font-medium text-ink">
              <Mail className="w-4 h-4 text-accent" strokeWidth={1.5} />
              <span>support@meetspace.example</span>
            </div>
            <p className="font-mono text-[11px] uppercase tracking-wider text-ink-soft">
              THỜI GIAN PHẢN HỒI MẪU: THỨ 2 – THỨ 6 · 09:00 – 18:00 (GMT+7)
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
