import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";

export const metadata: Metadata = {
  title: "Chính sách quyền riêng tư",
  description: "Chính sách bảo vệ dữ liệu cá nhân và quyền riêng tư trên MeetSpace.",
};

export default function PrivacyPage() {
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
          <span className="text-xs text-ink-soft">Quyền riêng tư</span>
        </header>

        <article className="bg-paper border border-line rounded-xl p-6 sm:p-8 space-y-6">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-ink">
            Chính sách quyền riêng tư
          </h1>

          <section className="space-y-2 border-t border-line pt-5">
            <h2 className="text-base font-semibold text-ink">1. Dữ liệu âm thanh & hình ảnh</h2>
            <p className="text-sm text-ink-soft leading-relaxed">
              Luồng camera và micro được truyền trực tiếp qua kết nối WebRTC mã hóa đầu-cuối DTLS-SRTP giữa các thiết bị trong phòng, không tự ý lưu video nếu bạn không bấm ghi hình.
            </p>
          </section>

          <section className="space-y-2 border-t border-line pt-5">
            <h2 className="text-base font-semibold text-ink">2. Thông tin phòng & tài khoản</h2>
            <p className="text-sm text-ink-soft leading-relaxed">
              Tên hiển thị, mã phòng và tin nhắn trong phòng được lưu vừa đủ để đồng bộ danh sách thành viên và lịch sử trò chuyện của buổi họp.
            </p>
          </section>
        </article>
      </div>
    </div>
  );
}
