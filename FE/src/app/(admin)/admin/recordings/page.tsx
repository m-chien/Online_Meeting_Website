"use client";

import * as React from "react";
import Link from "next/link";
import { Film, RotateCcw, Search } from "lucide-react";
import {
  AdminButton,
  AdminCard,
  AdminInput,
  AdminTable,
  AdminTableBody,
  AdminTableCell,
  AdminTableContainer,
  AdminTableHead,
  AdminTableHeader,
  AdminTableRow,
} from "@/components/admin";
import { adminApi } from "@/lib/api";
import type { AdminRecording, PageResponse } from "@/lib/api";

const numberFormatter = new Intl.NumberFormat("vi-VN");
const dateFormatter = new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium", timeStyle: "short" });

function toStartInstant(date: string) {
  return date ? new Date(`${date}T00:00:00`).toISOString() : undefined;
}

function toEndInstant(date: string) {
  return date ? new Date(`${date}T23:59:59.999`).toISOString() : undefined;
}

function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${numberFormatter.format(bytes)} B`;
  const units = ["KB", "MB", "GB", "TB"];
  const exponent = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length);
  return `${(bytes / 1024 ** exponent).toLocaleString("vi-VN", { maximumFractionDigits: 1 })} ${units[exponent - 1]}`;
}

export default function AdminRecordingsPage() {
  const [recordingsPage, setRecordingsPage] = React.useState<PageResponse<AdminRecording> | null>(null);
  const [searchInput, setSearchInput] = React.useState("");
  const [keyword, setKeyword] = React.useState("");
  const [meetingIdInput, setMeetingIdInput] = React.useState("");
  const [meetingId, setMeetingId] = React.useState("");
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
        return adminApi.listRecordings({
          page,
          size: 20,
          keyword,
          meetingId,
          from: toStartInstant(fromDate),
          to: toEndInstant(toDate),
        });
      })
      .then((data) => {
        if (!cancelled) setRecordingsPage(data);
      })
      .catch((requestError: unknown) => {
        if (!cancelled) setError(requestError instanceof Error ? requestError.message : "Không tải được danh sách bản ghi.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [dateRangeInvalid, fromDate, keyword, meetingId, page, reloadKey, toDate]);

  const recordings = recordingsPage?.content ?? [];

  return (
    <section className="mx-auto w-full max-w-7xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.12em] text-admin-secondary-text">Quản trị hệ thống</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-admin-charcoal">Bản ghi</h1>
          <p className="mt-1 text-sm text-admin-secondary-text">Tra cứu metadata và dung lượng bản ghi cuộc họp.</p>
        </div>
        <div className="inline-flex items-center gap-2 self-start rounded-lg border border-admin-border bg-admin-white px-3 py-2 text-sm text-admin-secondary-text sm:self-auto">
          <Film className="h-4 w-4 text-admin-dark-accent" />
          {recordingsPage ? `${numberFormatter.format(recordingsPage.totalElements)} bản ghi` : "Đang tải…"}
        </div>
      </div>

      <AdminCard className="p-4 sm:p-5">
        <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2 xl:flex xl:flex-nowrap">
          <label className="relative block sm:col-span-2 xl:min-w-0 xl:flex-1">
            <span className="sr-only">Tìm tiêu đề, host hoặc mã cuộc họp</span>
            <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-admin-secondary-text" />
            <AdminInput value={searchInput} onChange={(event) => setSearchInput(event.target.value)} placeholder="Tìm tiêu đề, host hoặc mã họp…" className="pl-9" />
          </label>
          <label className="block sm:col-span-2 xl:w-48 xl:shrink-0">
            <span className="sr-only">Lọc theo mã cuộc họp</span>
            <AdminInput value={meetingIdInput} onChange={(event) => setMeetingIdInput(event.target.value)} placeholder="Mã cuộc họp chính xác" />
          </label>
          <label className="block xl:w-40 xl:shrink-0">
            <span className="sr-only">Tạo từ ngày</span>
            <AdminInput type="date" aria-label="Tạo từ ngày" value={fromDate} onChange={(event) => { setFromDate(event.target.value); setPage(0); }} />
          </label>
          <label className="block xl:w-40 xl:shrink-0">
            <span className="sr-only">Tạo đến ngày</span>
            <AdminInput type="date" aria-label="Tạo đến ngày" value={toDate} onChange={(event) => { setToDate(event.target.value); setPage(0); }} />
          </label>
          <div className="flex items-center justify-end gap-2 sm:col-span-2 xl:shrink-0">
            <AdminButton variant="outline" onClick={() => { setSearchInput(""); setKeyword(""); setMeetingIdInput(""); setMeetingId(""); setFromDate(""); setToDate(""); setPage(0); }}>
              <RotateCcw aria-hidden="true" className="h-4 w-4" />Xóa bộ lọc
            </AdminButton>
            <AdminButton onClick={() => { setKeyword(searchInput.trim()); setMeetingId(meetingIdInput.trim()); setPage(0); }}>
              <Search aria-hidden="true" className="h-4 w-4" />Tìm
            </AdminButton>
          </div>
        </div>
      </AdminCard>

      {dateRangeInvalid && <p role="alert" className="text-sm text-admin-secondary-text">Ngày bắt đầu phải trước hoặc bằng ngày kết thúc.</p>}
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
              <AdminTableHeader>Bản ghi</AdminTableHeader>
              <AdminTableHeader>Cuộc họp</AdminTableHeader>
              <AdminTableHeader>Dung lượng</AdminTableHeader>
              <AdminTableHeader>Thời lượng</AdminTableHeader>
              <AdminTableHeader>Lượt xem</AdminTableHeader>
              <AdminTableHeader>Ngày tạo</AdminTableHeader>
            </AdminTableRow>
          </AdminTableHead>
          <AdminTableBody>
            {loading && recordings.length === 0 ? (
              Array.from({ length: 6 }).map((_, index) => (
                <AdminTableRow key={`loading-${index}`} aria-hidden="true">
                  <AdminTableCell colSpan={6}><div className="h-5 w-full max-w-lg animate-pulse rounded bg-admin-background" /></AdminTableCell>
                </AdminTableRow>
              ))
            ) : recordings.length > 0 ? (
              recordings.map((recording) => (
                <AdminTableRow key={recording.id}>
                  <AdminTableCell>
                    <div className="min-w-48">
                      <p className="font-medium text-admin-charcoal">{recording.title || "Bản ghi cuộc họp"}</p>
                      <p className="mt-0.5 text-xs text-admin-secondary-text">{recording.hostName || "Không rõ host"}</p>
                    </div>
                  </AdminTableCell>
                  <AdminTableCell>
                    <Link href={`/admin/meetings/${encodeURIComponent(recording.meetingId)}`} className="font-mono text-xs text-admin-dark-accent underline-offset-4 hover:underline focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-admin-dark-accent">
                      {recording.meetingId}
                    </Link>
                  </AdminTableCell>
                  <AdminTableCell className="whitespace-nowrap text-sm text-admin-charcoal">{formatFileSize(recording.fileSizeBytes)}</AdminTableCell>
                  <AdminTableCell className="whitespace-nowrap text-sm text-admin-secondary-text">{recording.duration || "—"}</AdminTableCell>
                  <AdminTableCell className="whitespace-nowrap text-sm tabular-nums text-admin-secondary-text">{numberFormatter.format(recording.views)}</AdminTableCell>
                  <AdminTableCell className="whitespace-nowrap text-sm text-admin-secondary-text">
                    {recording.createdAt ? dateFormatter.format(new Date(recording.createdAt)) : "—"}
                  </AdminTableCell>
                </AdminTableRow>
              ))
            ) : (
              <AdminTableRow>
                <AdminTableCell colSpan={6} className="py-12 text-center">
                  <p className="text-sm font-medium text-admin-charcoal">Không tìm thấy bản ghi</p>
                  <p className="mt-1 text-xs text-admin-secondary-text">Thử thay đổi từ khóa hoặc bộ lọc.</p>
                </AdminTableCell>
              </AdminTableRow>
            )}
          </AdminTableBody>
        </AdminTable>
      </AdminTableContainer>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-admin-secondary-text">
          {recordingsPage && recordings.length > 0
            ? `Hiển thị ${numberFormatter.format(page * recordingsPage.size + 1)}–${numberFormatter.format(page * recordingsPage.size + recordings.length)} trong ${numberFormatter.format(recordingsPage.totalElements)}`
            : ""}
        </p>
        <div className="flex items-center justify-end gap-2">
          <AdminButton variant="outline" size="sm" disabled={loading || page <= 0} onClick={() => setPage((value) => Math.max(0, value - 1))}>Trước</AdminButton>
          <span className="min-w-20 text-center text-xs tabular-nums text-admin-secondary-text">
            Trang {recordingsPage ? recordingsPage.page + 1 : page + 1} / {recordingsPage ? Math.max(1, recordingsPage.totalPages) : 1}
          </span>
          <AdminButton variant="outline" size="sm" disabled={loading || !recordingsPage || recordingsPage.last} onClick={() => setPage((value) => value + 1)}>Tiếp</AdminButton>
        </div>
      </div>
    </section>
  );
}
