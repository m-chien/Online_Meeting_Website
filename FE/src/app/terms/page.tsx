import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";

export const metadata: Metadata = {
  title: "Điều khoản sử dụng",
  description: "Điều khoản sử dụng dịch vụ phòng họp trực tuyến MeetSpace.",
};

export default function TermsPage() {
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
            ĐIỀU KHOẢN · BẢN MẪU
          </span>
        </header>

        <article className="space-y-6">
          <div className="p-3 bg-paper-deep border border-line rounded-sm text-xs text-ink-soft">
            <strong className="text-ink">Ghi chú:</strong> Đây là nội dung mẫu để kiểm tra cấu trúc trang. Vui lòng thay bằng điều khoản chính thức của đơn vị bạn trước khi phát hành.
          </div>

          <h1 className="font-editorial text-4xl font-medium text-ink">
            Điều khoản sử dụng
          </h1>

          <section className="space-y-2 border-t border-line pt-5">
            <h2 className="font-editorial text-xl font-medium">1. Phạm vi sử dụng</h2>
            <p className="text-sm text-ink-soft leading-relaxed">
              MeetSpace cung cấp phòng họp video, âm thanh và trao đổi tin nhắn phục vụ học tập, làm việc nhóm và hội thảo trực tuyến hợp pháp.
            </p>
          </section>

          <section className="space-y-2 border-t border-line pt-5">
            <h2 className="font-editorial text-xl font-medium">2. Trách nhiệm người tham gia</h2>
            <p className="text-sm text-ink-soft leading-relaxed">
              Người dùng chịu trách nhiệm về nội dung âm thanh, hình ảnh chia sẻ trong phòng và không phát tán nội dung vi phạm pháp luật hoặc quyền riêng tư của thành viên khác.
            </p>
          </section>

          <section className="space-y-2 border-t border-line pt-5">
            <h2 className="font-editorial text-xl font-medium">3. Liên hệ cập nhật</h2>
            <p className="text-sm text-ink-soft leading-relaxed">
              Mọi câu hỏi về điều khoản vui lòng gửi qua trang <Link href="/contact" className="text-accent underline">Liên hệ</Link>.
            </p>
          </section>
        </article>
      </div>
    </div>
  );
}
