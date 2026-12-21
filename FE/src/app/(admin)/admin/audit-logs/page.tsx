"use client";

import * as React from "react";
import { Activity, Clock3, RotateCcw, Search, ShieldCheck } from "lucide-react";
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
import type { AdminAuditLog, PageResponse } from "@/lib/api";

const numberFormatter = new Intl.NumberFormat("vi-VN");
const dateFormatter = new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium", timeStyle: "short" });

const actionLabels: Record<string, string> = {
  USER_STATUS_CHANGED: "Thay đổi trạng thái tài khoản",
  USER_ROLE_CHANGED: "Thay đổi vai trò tài khoản",
};

function formatChangeDetails(details?: string) {
  if (details === "Mở khóa tài khoản" || details === "enabled=false -> true") return "Mở khóa tài khoản";
  if (details === "Khóa tài khoản" || details === "enabled=true -> false") return "Khóa tài khoản";
  return details || "—";
}

function toStartInstant(date: string) {
  return date ? new Date(`${date}T00:00:00`).toISOString() : undefined;
}

function toEndInstant(date: string) {
  return date ? new Date(`${date}T23:59:59.999`).toISOString() : undefined;
}

export default function AdminAuditLogsPage() {
  const [logsPage, setLogsPage] = React.useState<PageResponse<AdminAuditLog> | null>(null);
  const [actorInput, setActorInput] = React.useState("");
  const [actorId, setActorId] = React.useState("");
  const [targetInput, setTargetInput] = React.useState("");
  const [targetId, setTargetId] = React.useState("");
  const [action, setAction] = React.useState("");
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
        return adminApi.listAuditLogs({
          page,
          size: 20,
          actorId,
          action,
          targetId,
          from: toStartInstant(fromDate),
          to: toEndInstant(toDate),
        });
      })
      .then((data) => {
        if (!cancelled) setLogsPage(data);
      })
      .catch((requestError: unknown) => {
        if (!cancelled) setError(requestError instanceof Error ? requestError.message : "Không tải được nhật ký quản trị.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [action, actorId, dateRangeInvalid, fromDate, page, reloadKey, targetId, toDate]);

  const logs = logsPage?.content ?? [];

  return (
    <section className="mx-auto w-full max-w-7xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.12em] text-admin-secondary-text">Quản trị hệ thống</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-admin-charcoal">Nhật ký quản trị</h1>
          <p className="mt-1 text-sm text-admin-secondary-text">Lịch sử thay đổi quyền và trạng thái tài khoản.</p>
        </div>
        <div className="inline-flex items-center gap-2 self-start rounded-lg border border-admin-border bg-admin-white px-3 py-2 text-sm text-admin-secondary-text sm:self-auto">
          <Activity className="h-4 w-4 text-admin-dark-accent" />
          {logsPage ? `${numberFormatter.format(logsPage.totalElements)} sự kiện` : "Đang tải…"}
        </div>
      </div>

      <AdminCard className="p-4 sm:p-5">
        <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2 xl:flex xl:flex-nowrap">
          <label className="block xl:min-w-0 xl:flex-[1.1]">
            <span className="sr-only">Mã tài khoản thực hiện</span>
            <AdminInput value={actorInput} onChange={(event) => setActorInput(event.target.value)} placeholder="Mã người thao tác" />
          </label>
          <label className="block xl:min-w-0 xl:flex-1">
            <span className="sr-only">Lọc theo hành động</span>
            <AdminSelect value={action} onChange={(event) => { setAction(event.target.value); setPage(0); }}>
              <option value="">Mọi hành động</option>
              <option value="USER_STATUS_CHANGED">Trạng thái tài khoản</option>
              <option value="USER_ROLE_CHANGED">Vai trò tài khoản</option>
            </AdminSelect>
          </label>
          <label className="block xl:min-w-0 xl:flex-[1.1]">
            <span className="sr-only">Mã tài khoản được tác động</span>
            <AdminInput value={targetInput} onChange={(event) => setTargetInput(event.target.value)} placeholder="Mã đối tượng" />
          </label>
          <label className="block xl:min-w-0 xl:flex-1">
            <span className="sr-only">Từ ngày</span>
            <AdminInput type="date" aria-label="Từ ngày" value={fromDate} onChange={(event) => { setFromDate(event.target.value); setPage(0); }} />
          </label>
          <label className="block xl:min-w-0 xl:flex-1">
            <span className="sr-only">Đến ngày</span>
            <AdminInput type="date" aria-label="Đến ngày" value={toDate} onChange={(event) => { setToDate(event.target.value); setPage(0); }} />
          </label>
          <div className="flex items-center justify-end gap-2 sm:col-span-2 xl:shrink-0">
            <AdminButton variant="outline" onClick={() => { setActorInput(""); setActorId(""); setTargetInput(""); setTargetId(""); setAction(""); setFromDate(""); setToDate(""); setPage(0); }}>
              <RotateCcw aria-hidden="true" className="h-4 w-4" />Xóa bộ lọc
            </AdminButton>
            <AdminButton onClick={() => { setActorId(actorInput.trim()); setTargetId(targetInput.trim()); setPage(0); }}>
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
              <AdminTableHeader>Thời điểm</AdminTableHeader>
              <AdminTableHeader>Người thao tác</AdminTableHeader>
              <AdminTableHeader>Hành động</AdminTableHeader>
              <AdminTableHeader>Đối tượng</AdminTableHeader>
              <AdminTableHeader>Thay đổi</AdminTableHeader>
            </AdminTableRow>
          </AdminTableHead>
          <AdminTableBody>
            {loading && logs.length === 0 ? (
              Array.from({ length: 6 }).map((_, index) => (
                <AdminTableRow key={`loading-${index}`} aria-hidden="true">
                  <AdminTableCell colSpan={5}><div className="h-5 w-full max-w-lg animate-pulse rounded bg-admin-background" /></AdminTableCell>
                </AdminTableRow>
              ))
            ) : logs.length > 0 ? (
              logs.map((log) => (
                <AdminTableRow key={log.id}>
                  <AdminTableCell className="whitespace-nowrap">
                    <span className="inline-flex items-center gap-1.5 text-sm text-admin-secondary-text">
                      <Clock3 className="h-3.5 w-3.5" />
                      {dateFormatter.format(new Date(log.occurredAt))}
                    </span>
                  </AdminTableCell>
                  <AdminTableCell>
                    <div className="min-w-44">
                      <p className="text-sm font-medium text-admin-charcoal">{log.actorEmail || "Admin"}</p>
                      <p className="mt-0.5 font-mono text-[11px] text-admin-secondary-text">{log.actorId}</p>
                    </div>
                  </AdminTableCell>
                  <AdminTableCell>
                    <AdminBadge variant="sage"><ShieldCheck className="mr-1.5 h-3.5 w-3.5" />{actionLabels[log.action] || log.action}</AdminBadge>
                  </AdminTableCell>
                  <AdminTableCell className="min-w-40 font-mono text-xs text-admin-secondary-text">{log.targetId}</AdminTableCell>
                  <AdminTableCell className="min-w-48 text-sm text-admin-charcoal">{formatChangeDetails(log.details)}</AdminTableCell>
                </AdminTableRow>
              ))
            ) : (
              <AdminTableRow>
                <AdminTableCell colSpan={5} className="py-12 text-center">
                  <p className="text-sm font-medium text-admin-charcoal">Chưa có nhật ký phù hợp</p>
                  <p className="mt-1 text-xs text-admin-secondary-text">Các thay đổi tài khoản được ghi lại tại đây.</p>
                </AdminTableCell>
              </AdminTableRow>
            )}
          </AdminTableBody>
        </AdminTable>
      </AdminTableContainer>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-admin-secondary-text">
          {logsPage && logs.length > 0
            ? `Hiển thị ${numberFormatter.format(page * logsPage.size + 1)}–${numberFormatter.format(page * logsPage.size + logs.length)} trong ${numberFormatter.format(logsPage.totalElements)}`
            : ""}
        </p>
        <div className="flex items-center justify-end gap-2">
          <AdminButton variant="outline" size="sm" disabled={loading || page <= 0} onClick={() => setPage((value) => Math.max(0, value - 1))}>Trước</AdminButton>
          <span className="min-w-20 text-center text-xs tabular-nums text-admin-secondary-text">
            Trang {logsPage ? logsPage.page + 1 : page + 1} / {logsPage ? Math.max(1, logsPage.totalPages) : 1}
          </span>
          <AdminButton variant="outline" size="sm" disabled={loading || !logsPage || logsPage.last} onClick={() => setPage((value) => value + 1)}>Tiếp</AdminButton>
        </div>
      </div>
    </section>
  );
}
