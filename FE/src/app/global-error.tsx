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
      <body className="min-h-screen bg-[#F4EEE3] text-[#1F1B16] flex items-center justify-center p-6 font-sans">
        <div className="max-w-md w-full bg-[#F4EEE3] border border-[#1F1B16] p-8 shadow-[4px_4px_0_0_#1F1B16] space-y-4">
          <p className="font-mono text-xs uppercase tracking-wider text-[#A3322A]">
            LỖI HỆ THỐNG
          </p>
          <h1 className="text-2xl font-serif font-medium">
            Ứng dụng cần tải lại một chút.
          </h1>
          <p className="text-sm text-[#5C5348] leading-relaxed">
            Phiên hiển thị vừa gặp gián đoạn ngoài ý muốn. Hãy nhấn nút bên dưới để khôi phục ngay.
          </p>
          <button
            type="button"
            onClick={reset}
            className="px-4 py-2.5 bg-[#C4502B] text-[#FFF6EC] border border-[#1F1B16] shadow-[2px_2px_0_0_#1F1B16] text-xs font-medium cursor-pointer"
          >
            Thử lại
          </button>
        </div>
      </body>
    </html>
  );
}
