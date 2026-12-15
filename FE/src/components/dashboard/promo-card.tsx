"use client";

import * as React from "react";
import Link from "next/link";
import { ShieldCheck, Settings } from "lucide-react";
import { MeetSpaceLogo } from "@/components/ui/brand-icons";
import { useLanguage } from "@/lib/i18n";

export function PromoCard() {
  const { isVietnamese } = useLanguage();
  return (
    <div className="rounded-2xl p-5 studio-card space-y-4">
      <div className="flex items-start gap-3">
        <MeetSpaceLogo className="w-10 h-10 shrink-0" />
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-sm font-bold text-ink">MeetSpace Studio</span>
            <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full bg-paper-deep text-ink-soft border border-line">
              HD 720p
            </span>
          </div>
          <p className="text-xs text-ink-soft leading-relaxed">
            {isVietnamese
              ? "Truyền hình ảnh và âm thanh trực tiếp độ trễ thấp, đồng bộ danh bạ và lưu trữ bản ghi an toàn."
              : "Low-latency WebRTC video, synced contacts, and secure cloud recordings."}
          </p>
        </div>
      </div>

      <div className="pt-3 border-t border-line flex items-center justify-between text-xs">
        <div className="flex items-center gap-1.5 text-accent font-semibold">
          <ShieldCheck className="w-4 h-4" />
          <span>{isVietnamese ? "Mã hóa DTLS-SRTP" : "DTLS-SRTP encrypted"}</span>
        </div>

        <Link
          href="/settings"
          className="text-accent hover:underline font-semibold inline-flex items-center gap-1 transition-colors"
        >
          <Settings className="w-3.5 h-3.5" />
          <span>{isVietnamese ? "Cài đặt" : "Settings"}</span>
        </Link>
      </div>
    </div>
  );
}
