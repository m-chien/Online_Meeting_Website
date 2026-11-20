"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { MeetSpaceLogo } from "@/components/ui/brand-icons";
import { useLanguage } from "@/lib/i18n";

export function PromoCard() {
  const { isVietnamese } = useLanguage();
  return (
    <div className="rounded-sm p-5 bg-room text-paper border border-ink shadow-hard">
      <div className="flex items-start gap-3.5">
        <MeetSpaceLogo className="w-10 h-10 shrink-0" />
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <span className="font-editorial text-base font-medium text-paper">
              MeetSpace
            </span>
            <span className="font-mono text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded-sm bg-room-soft text-paper/80 border border-paper/20">
              WebRTC
            </span>
          </div>
          <p className="text-xs text-paper/75 leading-relaxed">
            {isVietnamese
              ? "Phòng họp trực tuyến gọn gàng, truyền hình ảnh trực tiếp độ trễ thấp và lưu trữ đồng bộ."
              : "Focused online meeting rooms with low-latency WebRTC video and synced notes."}
          </p>
        </div>
      </div>

      <div className="mt-4 pt-3.5 border-t border-paper/15 flex items-center justify-between">
        <div className="flex items-center gap-1.5 font-mono text-[11px] text-paper/80">
          <ShieldCheck className="w-3.5 h-3.5 text-moss" strokeWidth={1.5} />
          <span>{isVietnamese ? "Mã hóa DTLS-SRTP" : "DTLS-SRTP Encrypted"}</span>
        </div>

        <Link
          href="/settings"
          className="font-mono text-[11px] uppercase tracking-wider text-paper hover:text-accent flex items-center gap-1 transition-colors"
        >
          <span>{isVietnamese ? "Cài đặt" : "Settings"}</span>
          <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} />
        </Link>
      </div>
    </div>
  );
}
