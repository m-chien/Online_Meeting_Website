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
    <div className="min-h-screen w-full bg-paper bg-paper-grain text-ink flex items-center justify-center px-6 py-12">
      <div className="max-w-lg w-full bg-paper border border-ink rounded-sm shadow-hard p-8 space-y-5">
        <span className="inline-block font-mono text-[11px] uppercase tracking-wider px-2 py-0.5 bg-danger/10 text-danger border border-danger/40 rounded-sm">
          CÓ SỰ CỐ TẠM THỜI
        </span>
        <h1 className="font-editorial text-3xl font-medium text-ink leading-tight">
          Trang này vừa gặp chút <em className="italic text-accent font-normal">trục trặc</em>.
        </h1>
        <p className="text-sm text-ink-soft leading-relaxed">
          Rất xin lỗi vì gián đoạn này. Bạn có thể bấm thử tải lại bên dưới hoặc quay về trang chính.
        </p>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <Button variant="accent" onClick={reset} className="gap-2 text-xs">
            <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.5} />
            <span>Thử lại</span>
          </Button>
          <Link href="/">
            <Button variant="outline" className="text-xs">
              Về trang chủ
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
