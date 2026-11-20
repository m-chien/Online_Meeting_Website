import * as React from "react";

/**
 * Ticket-shaped loading skeleton matching MeetingTicket geometry (no shimmer gradient).
 */
export function TicketSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div
      className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pb-4"
      aria-busy="true"
      aria-label="Đang tải danh sách chuyến họp"
    >
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="ticket-shadow-wrap">
          {/* Upper ticket body skeleton */}
          <div className="ticket-notched-body bg-paper-deep border border-b-0 border-line rounded-t-sm p-5 min-h-[222px] flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-line">
                <span className="h-5 w-28 bg-paper border border-line rounded-sm" />
                <span className="h-5 w-20 bg-paper border border-line rounded-sm" />
              </div>
              <div className="mt-4 space-y-2.5">
                <span className="block h-5 w-4/5 bg-paper rounded-sm" />
                <span className="block h-3.5 w-full bg-paper/70 rounded-sm" />
                <span className="block h-3.5 w-2/3 bg-paper/70 rounded-sm" />
              </div>
            </div>
            <div className="pt-3 border-t border-line flex items-center justify-between">
              <span className="h-4 w-28 bg-paper rounded-sm" />
              <span className="h-4 w-20 bg-paper rounded-sm" />
            </div>
          </div>

          {/* Perforated stub skeleton */}
          <div className="ticket-notched-stub -mt-px relative bg-paper border border-t-0 border-line rounded-b-sm px-5 py-3.5 flex items-center justify-between">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-0 left-3 right-3 border-t border-dashed border-line"
            />
            <div className="flex items-center gap-2.5">
              <span className="w-7 h-7 rounded-full bg-paper-deep border border-line" />
              <div className="space-y-1">
                <span className="block h-3 w-20 bg-paper-deep rounded-sm" />
                <span className="block h-2.5 w-14 bg-paper-deep rounded-sm" />
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-8 h-8 rounded-sm bg-paper-deep border border-line" />
              <span className="w-20 h-8 rounded-sm bg-paper-deep border border-line" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
