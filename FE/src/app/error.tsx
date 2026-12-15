"use client";

import * as React from "react";
import Link from "next/link";
import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="min-h-screen w-full bg-canvas text-ink flex items-center justify-center px-6 py-12">
      <div className="max-w-md w-full bg-paper border border-line rounded-2xl shadow-sm p-8 space-y-5">
        <span className="inline-block text-xs font-medium px-2.5 py-1 bg-danger/10 text-danger rounded-full">
          Đã xảy ra sự cố
        </span>
        <h1 className="text-2xl font-bold text-ink tracking-tight leading-snug">
          Trang này vừa gặp gián đoạn tạm thời.
        </h1>
        <p className="text-sm text-ink-soft leading-relaxed">
          Rất xin lỗi vì sự bất tiện này. Bạn có thể bấm thử tải lại bên dưới hoặc quay về trang chủ.
        </p>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <Button variant="accent" onClick={reset} className="gap-2">
            <RotateCcw className="w-4 h-4" />
            <span>Thử lại</span>
          </Button>
          <Link href="/">
            <Button variant="outline">Về trang chủ</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
