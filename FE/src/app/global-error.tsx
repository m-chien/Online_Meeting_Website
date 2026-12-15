"use client";

import * as React from "react";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="vi">
      <body className="min-h-screen bg-[#F7F8FA] text-[#111827] flex items-center justify-center p-6 font-sans">
        <div className="max-w-md w-full bg-white border border-[#E5E7EB] rounded-2xl p-8 shadow-sm space-y-4">
          <p className="text-xs font-semibold text-[#DC2626]">Lỗi hệ thống</p>
          <h1 className="text-2xl font-bold tracking-tight">
            Ứng dụng cần tải lại một chút.
          </h1>
          <p className="text-sm text-[#5B6472] leading-relaxed">
            Phiên hiển thị vừa gặp gián đoạn ngoài ý muốn. Hãy nhấn nút bên dưới để khôi phục ngay.
          </p>
          <button
            type="button"
            onClick={reset}
            className="px-4 py-2.5 bg-[#0F766E] hover:bg-[#0D655E] text-white rounded-lg text-sm font-medium cursor-pointer transition-colors"
          >
            Thử lại
          </button>
        </div>
      </body>
    </html>
  );
}
