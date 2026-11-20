import * as React from "react";

export default function DashboardLoading() {
  return (
    <div
      className="px-4 md:px-8 py-7 max-w-7xl mx-auto space-y-6"
      aria-busy="true"
      aria-label="Đang tải dữ liệu"
    >
      <div className="pb-5 border-b border-line space-y-3">
        <div className="h-4 w-44 bg-paper-deep border border-line rounded-sm" />
        <div className="h-12 w-72 bg-paper-deep border border-line rounded-sm" />
        <div className="h-4 w-96 max-w-full bg-paper-deep border border-line rounded-sm" />
      </div>

      <div className="h-36 bg-paper-deep border border-line rounded-sm" />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div
            key={i}
            className="h-56 bg-paper-deep border border-line rounded-sm p-5 flex flex-col justify-between"
          >
            <div className="flex justify-between pb-3 border-b border-line">
              <div className="h-4 w-24 bg-paper rounded-sm" />
              <div className="h-4 w-16 bg-paper rounded-sm" />
            </div>
            <div className="space-y-2">
              <div className="h-5 w-4/5 bg-paper rounded-sm" />
              <div className="h-3.5 w-full bg-paper/70 rounded-sm" />
            </div>
            <div className="pt-3 border-t border-dashed border-line flex justify-between">
              <div className="h-6 w-24 bg-paper rounded-sm" />
              <div className="h-7 w-20 bg-paper rounded-sm" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
