"use client";

import * as React from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";

interface StationEmptyStateProps {
  isVietnamese: boolean;
  onCreateClick: () => void;
  hasFilter?: boolean;
  onClearFilter?: () => void;
}

/**
 * Editorial SVG train-station architectural line illustration for empty state.
 */
export function StationEmptyState({
  isVietnamese,
  onCreateClick,
  hasFilter = false,
  onClearFilter,
}: StationEmptyStateProps) {
  return (
    <div className="bg-paper border border-ink rounded-sm shadow-hard px-6 py-12 text-center space-y-5">
      <div className="mx-auto w-56 max-w-full text-ink" aria-hidden="true">
        <svg viewBox="0 0 240 110" fill="none" className="w-full h-auto">
          {/* Horizon track */}
          <line x1="10" y1="92" x2="230" y2="92" stroke="#1F1B16" strokeWidth="1.5" />
          <line x1="20" y1="98" x2="220" y2="98" stroke="#D6CAB6" strokeWidth="1.5" strokeDasharray="6 6" />

          {/* Station Roof & Gables */}
          <path d="M44 46L120 18L196 46" stroke="#1F1B16" strokeWidth="1.5" strokeLinejoin="round" />
          <line x1="56" y1="46" x2="184" y2="46" stroke="#1F1B16" strokeWidth="1.5" />

          {/* Pillars & Platform Arch */}
          <rect x="64" y="46" width="112" height="46" fill="#EAE1D0" stroke="#1F1B16" strokeWidth="1.5" />
          <path d="M98 92V66C98 56 142 56 142 66V92" fill="#F4EEE3" stroke="#1F1B16" strokeWidth="1.5" />

          {/* Station Clock */}
          <circle cx="120" cy="36" r="7.5" fill="#F4EEE3" stroke="#1F1B16" strokeWidth="1.5" />
          <path d="M120 32V36L123 38" stroke="#C4502B" strokeWidth="1.5" strokeLinecap="round" />

          {/* Platform Signal Dot */}
          <line x1="204" y1="54" x2="204" y2="92" stroke="#1F1B16" strokeWidth="1.5" />
          <circle cx="204" cy="50" r="4" fill="#C4502B" stroke="#1F1B16" strokeWidth="1.2" />
        </svg>
      </div>

      <div className="space-y-1.5 max-w-md mx-auto">
        <h3 className="font-editorial text-2xl font-medium text-ink">
          {hasFilter
            ? isVietnamese
              ? "Không có chuyến nào khớp bộ lọc"
              : "No matching departures found"
            : isVietnamese
            ? "Hôm nay chưa có chuyến nào."
            : "No departures scheduled today."}
        </h3>
        <p className="text-xs text-ink-soft leading-relaxed">
          {hasFilter
            ? isVietnamese
              ? "Thử xóa từ khóa lọc hoặc mở một phòng họp mới ngay lúc này."
              : "Clear your filter or open a fresh meeting room now."
            : isVietnamese
            ? "Sân ga đang trống. Mở một phòng mới nhé?"
            : "The platform is quiet. Open a new meeting room?"}
        </p>
      </div>

      <div className="flex items-center justify-center gap-2.5 pt-1">
        {hasFilter && onClearFilter && (
          <Button variant="outline" size="sm" onClick={onClearFilter} className="text-xs">
            {isVietnamese ? "Xóa bộ lọc" : "Reset filter"}
          </Button>
        )}
        <Button variant="accent" size="sm" onClick={onCreateClick} className="text-xs gap-1.5">
          <Plus className="w-3.5 h-3.5" strokeWidth={1.5} />
          <span>{isVietnamese ? "Mở phòng mới" : "Open New Room"}</span>
        </Button>
      </div>
    </div>
  );
}
