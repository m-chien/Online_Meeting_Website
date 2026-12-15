import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";

export const metadata: Metadata = {
  title: "Điều khoản sử dụng",
  description: "Điều khoản sử dụng dịch vụ phòng họp trực tuyến MeetSpace.",
};

export default function TermsPage() {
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
          <span className="text-xs text-ink-soft">Điều khoản sử dụng</span>
        </header>

        <article className="bg-paper border border-line rounded-xl p-6 sm:p-8 space-y-6">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-ink">
            Điều khoản sử dụng
          </h1>

          <section className="space-y-2 border-t border-line pt-5">
            <h2 className="text-base font-semibold text-ink">1. Phạm vi sử dụng</h2>
            <p className="text-sm text-ink-soft leading-relaxed">
              MeetSpace cung cấp phòng họp video, âm thanh và trao đổi tin nhắn phục vụ học tập, làm việc nhóm và hội thảo trực tuyến hợp pháp.
            </p>
          </section>

          <section className="space-y-2 border-t border-line pt-5">
            <h2 className="text-base font-semibold text-ink">2. Trách nhiệm người tham gia</h2>
            <p className="text-sm text-ink-soft leading-relaxed">
              Người dùng chịu trách nhiệm về nội dung âm thanh, hình ảnh chia sẻ trong phòng và không phát tán nội dung vi phạm pháp luật hoặc quyền riêng tư của thành viên khác.
            </p>
          </section>

          <section className="space-y-2 border-t border-line pt-5">
            <h2 className="text-base font-semibold text-ink">3. Liên hệ cập nhật</h2>
            <p className="text-sm text-ink-soft leading-relaxed">
              Mọi câu hỏi về điều khoản vui lòng gửi qua trang{" "}
              <Link href="/contact" className="text-accent hover:underline font-medium">
                Liên hệ
              </Link>
              .
            </p>
          </section>
        </article>
      </div>
    </div>
  );
}
