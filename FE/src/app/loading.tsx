import * as React from "react";

export default function RootLoading() {
  return (
    <div
      className="min-h-screen w-full bg-paper text-ink px-6 md:px-10 py-10"
      aria-busy="true"
      aria-label="Đang tải trang"
    >
      <div className="max-w-6xl mx-auto space-y-8">
        <div className="pb-5 border-b border-line flex items-center justify-between">
          <div className="h-7 w-40 bg-paper-deep border border-line rounded-sm" />
          <div className="h-9 w-28 bg-paper-deep border border-line rounded-sm" />
        </div>

        <div className="space-y-3 max-w-xl">
          <div className="h-4 w-32 bg-paper-deep border border-line rounded-sm" />
          <div className="h-12 w-full bg-paper-deep border border-line rounded-sm" />
          <div className="h-4 w-4/5 bg-paper-deep border border-line rounded-sm" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="h-52 bg-paper-deep border border-line rounded-sm p-5 flex flex-col justify-between"
            >
              <div className="h-5 w-24 bg-paper border border-line rounded-sm" />
              <div className="space-y-2">
                <div className="h-5 w-3/4 bg-paper border border-line rounded-sm" />
                <div className="h-3.5 w-full bg-paper border border-line rounded-sm" />
              </div>
              <div className="pt-3 border-t border-dashed border-line flex justify-between">
                <div className="h-6 w-20 bg-paper border border-line rounded-sm" />
                <div className="h-7 w-20 bg-paper border border-line rounded-sm" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
