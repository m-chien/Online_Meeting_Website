"use client";

import * as React from "react";
import Link from "next/link";
import { Sparkles, ArrowRight, ShieldCheck } from "lucide-react";
import { useLanguage } from "@/lib/i18n";

export function PromoCard() {
  const { isVietnamese } = useLanguage();
  return (
    <div className="bg-[#EDF1F5] rounded-2xl p-4 border border-[#E5E9EE] relative overflow-hidden">
      {/* Decorative subtle accent shape */}
      <div className="absolute -right-4 -bottom-4 w-24 h-24 rounded-full bg-[#D4A477]/15 blur-xl pointer-events-none" />

      <div className="flex items-start gap-3">
        <div className="w-9 h-9 rounded-xl bg-[#293B52] text-white flex items-center justify-center shrink-0 shadow-xs">
          <Sparkles className="w-4 h-4 text-[#D4A477]" />
        </div>
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-[#263345]">MeetSpace Enterprise</span>
            <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.2 rounded-md bg-[#D4A477]/25 text-[#8F5F2B]">
              MongoDB
            </span>
          </div>
          <p className="text-xs text-[#7B8795] leading-relaxed">
            {isVietnamese
              ? "Tự động tóm tắt biên bản họp AI, ghi hình đám mây và đồng bộ cơ sở dữ liệu MongoDB NoSQL."
              : "Automatic meeting minutes, speaker AI diarization, and cloud recordings stored in MongoDB."}
          </p>
        </div>
      </div>

      <div className="mt-3 pt-3 border-t border-[#E5E9EE]/80 flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-[11px] text-[#263345] font-medium">
          <ShieldCheck className="w-3.5 h-3.5 text-[#739B85]" />
          <span>{isVietnamese ? "Video HD 60fps & WebRTC" : "Unlimited HD Video & WebRTC"}</span>
        </div>

        <Link href="/settings">
          <button className="text-xs font-semibold text-[#293B52] hover:text-[#1B2737] flex items-center gap-1 group">
            <span>{isVietnamese ? "Tìm hiểu" : "Explore"}</span>
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
          </button>
        </Link>
      </div>
    </div>
  );
}

