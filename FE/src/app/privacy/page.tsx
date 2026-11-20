import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";

export const metadata: Metadata = {
  title: "Chính sách quyền riêng tư",
  description: "Chính sách bảo vệ dữ liệu cá nhân và quyền riêng tư trên MeetSpace.",
};

export default function PrivacyPage() {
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
            QUYỀN RIÊNG TƯ · BẢN MẪU
          </span>
        </header>

        <article className="space-y-6">
          <div className="p-3 bg-paper-deep border border-line rounded-sm text-xs text-ink-soft">
            <strong className="text-ink">Ghi chú:</strong> Đây là nội dung mẫu. Hãy điền rõ thời gian lưu trữ log, email liên hệ xử lý dữ liệu trước khi đưa vào vận hành.
          </div>

          <h1 className="font-editorial text-4xl font-medium text-ink">
            Chính sách quyền riêng tư
          </h1>

          <section className="space-y-2 border-t border-line pt-5">
            <h2 className="font-editorial text-xl font-medium">1. Dữ liệu âm thanh & hình ảnh</h2>
            <p className="text-sm text-ink-soft leading-relaxed">
              Luồng camera và micro được truyền trực tiếp qua kết nối WebRTC mã hóa đầu-cuối DTLS-SRTP giữa các thiết bị trong phòng, không tự ý lưu video nếu bạn không bấm ghi hình.
            </p>
          </section>

          <section className="space-y-2 border-t border-line pt-5">
            <h2 className="font-editorial text-xl font-medium">2. Thông tin phòng & tài khoản</h2>
            <p className="text-sm text-ink-soft leading-relaxed">
              Tên hiển thị, mã phòng và tin nhắn trong phòng được lưu vừa đủ để đồng bộ danh sách thành viên và lịch sử trò chuyện của buổi họp.
            </p>
          </section>
        </article>
      </div>
    </div>
  );
}
