"use client";

import * as React from "react";
import Link from "next/link";
import { CalendarClock, RotateCcw, Search, Video } from "lucide-react";
import {
  AdminBadge,
  AdminButton,
  AdminCard,
  AdminInput,
  AdminSelect,
  AdminTable,
  AdminTableBody,
  AdminTableCell,
  AdminTableContainer,
  AdminTableHead,
  AdminTableHeader,
  AdminTableRow,
} from "@/components/admin";
import { adminApi } from "@/lib/api";
import type { AdminMeeting, PageResponse } from "@/lib/api";

const numberFormatter = new Intl.NumberFormat("vi-VN");
const dateFormatter = new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium", timeStyle: "short" });

const statusLabels: Record<AdminMeeting["status"], string> = {
  SCHEDULED: "Đã lên lịch",
  LIVE: "Đang diễn ra",
  ENDED: "Đã kết thúc",
  CANCELLED: "Đã hủy",
};

function toStartInstant(date: string) {
  return date ? new Date(`${date}T00:00:00`).toISOString() : undefined;
}

function toEndInstant(date: string) {
  return date ? new Date(`${date}T23:59:59.999`).toISOString() : undefined;
}

export default function AdminMeetingsPage() {
  const [meetingsPage, setMeetingsPage] = React.useState<PageResponse<AdminMeeting> | null>(null);
  const [searchInput, setSearchInput] = React.useState("");
  const [keyword, setKeyword] = React.useState("");
  const [status, setStatus] = React.useState<"" | AdminMeeting["status"]>("");
  const [fromDate, setFromDate] = React.useState("");
  const [toDate, setToDate] = React.useState("");
  const [page, setPage] = React.useState(0);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");
  const [reloadKey, setReloadKey] = React.useState(0);
  const dateRangeInvalid = Boolean(fromDate && toDate && fromDate > toDate);

  React.useEffect(() => {
    let cancelled = false;
    if (dateRangeInvalid) {
      void Promise.resolve().then(() => {
        if (!cancelled) {
          setLoading(false);
          setError("");
        }
      });
      return () => {
        cancelled = true;
      };
    }
    void Promise.resolve()
      .then(() => {
        if (!cancelled) {
          setLoading(true);
          setError("");
        }
        return adminApi.listMeetings({
          page,
          size: 20,
          keyword,
          status: status || undefined,
          from: toStartInstant(fromDate),
          to: toEndInstant(toDate),
        });
      })
      .then((data) => {
        if (!cancelled) setMeetingsPage(data);
      })
      .catch((requestError: unknown) => {
        if (!cancelled) setError(requestError instanceof Error ? requestError.message : "Không tải được danh sách cuộc họp.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [dateRangeInvalid, fromDate, keyword, page, reloadKey, status, toDate]);

  const meetings = meetingsPage?.content ?? [];

  return (
    <section className="mx-auto w-full max-w-7xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.12em] text-admin-secondary-text">Quản trị hệ thống</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-admin-charcoal">Cuộc họp</h1>
          <p className="mt-1 text-sm text-admin-secondary-text">Tra cứu cuộc họp và thông tin người tổ chức.</p>
        </div>
        <div className="inline-flex items-center gap-2 self-start rounded-lg border border-admin-border bg-admin-white px-3 py-2 text-sm text-admin-secondary-text sm:self-auto">
          <Video className="h-4 w-4 text-admin-dark-accent" />
          {meetingsPage ? `${numberFormatter.format(meetingsPage.totalElements)} cuộc họp` : "Đang tải…"}
        </div>
      </div>

      <AdminCard className="p-4 sm:p-5">
        <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2 xl:flex xl:flex-nowrap">
          <label className="relative block sm:col-span-2 xl:min-w-0 xl:flex-1">
            <span className="sr-only">Tìm tiêu đề hoặc mã cuộc họp</span>
            <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-admin-secondary-text" />
            <AdminInput value={searchInput} onChange={(event) => setSearchInput(event.target.value)} placeholder="Tìm tiêu đề hoặc mã…" className="pl-9" />
          </label>
          <label className="block xl:w-40 xl:shrink-0">
            <span className="sr-only">Lọc theo trạng thái</span>
            <AdminSelect value={status} onChange={(event) => { setStatus(event.target.value as typeof status); setPage(0); }}>
              <option value="">Mọi trạng thái</option>
              <option value="SCHEDULED">Đã lên lịch</option>
              <option value="LIVE">Đang diễn ra</option>
              <option value="ENDED">Đã kết thúc</option>
              <option value="CANCELLED">Đã hủy</option>
            </AdminSelect>
          </label>
          <label className="block xl:w-40 xl:shrink-0">
            <span className="sr-only">Lọc theo ngày tạo từ</span>
            <AdminInput type="date" aria-label="Tạo từ ngày" value={fromDate} onChange={(event) => { setFromDate(event.target.value); setPage(0); }} />
          </label>
          <label className="block xl:w-40 xl:shrink-0">
            <span className="sr-only">Lọc theo ngày tạo đến</span>
            <AdminInput type="date" aria-label="Tạo đến ngày" value={toDate} onChange={(event) => { setToDate(event.target.value); setPage(0); }} />
          </label>
          <div className="flex items-center justify-end gap-2 sm:col-span-2 xl:shrink-0">
            <AdminButton variant="outline" onClick={() => { setSearchInput(""); setKeyword(""); setStatus(""); setFromDate(""); setToDate(""); setPage(0); }}>
              <RotateCcw aria-hidden="true" className="h-4 w-4" />Xóa bộ lọc
            </AdminButton>
            <AdminButton onClick={() => { setKeyword(searchInput.trim()); setPage(0); }}>
              <Search aria-hidden="true" className="h-4 w-4" />Tìm
            </AdminButton>
          </div>
        </div>
      </AdminCard>

      {dateRangeInvalid && (
        <p role="alert" className="text-sm text-admin-secondary-text">Ngày bắt đầu phải trước hoặc bằng ngày kết thúc.</p>
      )}
      {error && (
        <div role="alert" className="flex flex-col gap-3 rounded-lg border border-admin-border bg-admin-white p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-admin-secondary-text">{error}</p>
          <AdminButton size="sm" variant="outline" onClick={() => setReloadKey((key) => key + 1)}>Tải lại</AdminButton>
        </div>
      )}

      <AdminTableContainer>
        <AdminTable>
          <AdminTableHead>
            <AdminTableRow className="hover:bg-admin-background">
              <AdminTableHeader>Cuộc họp</AdminTableHeader>
              <AdminTableHeader>Host</AdminTableHeader>
              <AdminTableHeader>Trạng thái</AdminTableHeader>
              <AdminTableHeader>Lịch họp</AdminTableHeader>
              <AdminTableHeader>Ngày tạo</AdminTableHeader>
            </AdminTableRow>
          </AdminTableHead>
          <AdminTableBody>
            {loading && meetings.length === 0 ? (
              Array.from({ length: 6 }).map((_, index) => (
                <AdminTableRow key={`loading-${index}`} aria-hidden="true">
                  <AdminTableCell colSpan={5}><div className="h-5 w-full max-w-lg animate-pulse rounded bg-admin-background" /></AdminTableCell>
                </AdminTableRow>
              ))
            ) : meetings.length > 0 ? (
              meetings.map((meeting) => (
                <AdminTableRow key={meeting.id}>
                  <AdminTableCell>
                    <div className="min-w-52">
                      <Link href={`/admin/meetings/${encodeURIComponent(meeting.id)}`} className="font-medium text-admin-charcoal underline-offset-4 hover:text-admin-dark-accent hover:underline focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-admin-dark-accent">
                        {meeting.title || "Cuộc họp chưa có tiêu đề"}
                      </Link>
                      <p className="mt-0.5 font-mono text-xs text-admin-secondary-text">{meeting.meetingCode}</p>
                    </div>
                  </AdminTableCell>
                  <AdminTableCell>
                    <div className="min-w-44">
                      <p className="text-sm font-medium text-admin-charcoal">{meeting.hostName || "Không rõ host"}</p>
                      <p className="mt-0.5 text-xs text-admin-secondary-text">{meeting.hostEmail || "—"}</p>
                    </div>
                  </AdminTableCell>
                  <AdminTableCell>
                    <AdminBadge variant={meeting.status === "LIVE" ? "dark" : meeting.status === "SCHEDULED" ? "sage" : "neutral"}>
                      {statusLabels[meeting.status]}
                    </AdminBadge>
                  </AdminTableCell>
                  <AdminTableCell className="min-w-44 whitespace-nowrap text-sm text-admin-secondary-text">
                    {meeting.scheduledStartAt ? (
                      <span className="inline-flex items-center gap-1.5"><CalendarClock className="h-3.5 w-3.5" />{dateFormatter.format(new Date(meeting.scheduledStartAt))}</span>
                    ) : "Cuộc họp tức thì"}
                  </AdminTableCell>
                  <AdminTableCell className="whitespace-nowrap text-sm text-admin-secondary-text">
                    {meeting.createdAt ? dateFormatter.format(new Date(meeting.createdAt)) : "—"}
                  </AdminTableCell>
                </AdminTableRow>
              ))
            ) : (
              <AdminTableRow>
                <AdminTableCell colSpan={5} className="py-12 text-center">
                  <p className="text-sm font-medium text-admin-charcoal">Không tìm thấy cuộc họp</p>
                  <p className="mt-1 text-xs text-admin-secondary-text">Thử thay đổi từ khóa hoặc bộ lọc.</p>
                </AdminTableCell>
              </AdminTableRow>
            )}
          </AdminTableBody>
        </AdminTable>
      </AdminTableContainer>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-admin-secondary-text">
          {meetingsPage && meetings.length > 0
            ? `Hiển thị ${numberFormatter.format(page * meetingsPage.size + 1)}–${numberFormatter.format(page * meetingsPage.size + meetings.length)} trong ${numberFormatter.format(meetingsPage.totalElements)}`
            : ""}
        </p>
        <div className="flex items-center justify-end gap-2">
          <AdminButton variant="outline" size="sm" disabled={loading || page <= 0} onClick={() => setPage((value) => Math.max(0, value - 1))}>Trước</AdminButton>
          <span className="min-w-20 text-center text-xs tabular-nums text-admin-secondary-text">
            Trang {meetingsPage ? meetingsPage.page + 1 : page + 1} / {meetingsPage ? Math.max(1, meetingsPage.totalPages) : 1}
          </span>
          <AdminButton variant="outline" size="sm" disabled={loading || !meetingsPage || meetingsPage.last} onClick={() => setPage((value) => value + 1)}>Tiếp</AdminButton>
        </div>
      </div>
    </section>
  );
}
