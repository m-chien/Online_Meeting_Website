"use client";

import * as React from "react";
import Link from "next/link";
import {
  Activity,
  CalendarClock,
  CircleCheck,
  Clock3,
  Film,
  RefreshCw,
  Users,
  Video,
} from "lucide-react";
import { AdminButton, AdminCard, AdminCardContent, AdminCardHeader, AdminCardTitle } from "@/components/admin";
import { adminApi } from "@/lib/api";
import type { AdminAuditLog, AdminOverviewResponse } from "@/lib/api";

const numberFormatter = new Intl.NumberFormat("vi-VN");
const dateFormatter = new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium", timeStyle: "short" });

const meetingStatuses = [
  { key: "scheduledMeetings", label: "Đã lên lịch" },
  { key: "liveMeetings", label: "Đang diễn ra" },
  { key: "endedMeetings", label: "Đã kết thúc" },
  { key: "cancelledMeetings", label: "Đã hủy" },
] as const;

export default function AdminOverviewPage() {
  const [overview, setOverview] = React.useState<AdminOverviewResponse | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");
  const [retryKey, setRetryKey] = React.useState(0);
  const [recentActivity, setRecentActivity] = React.useState<AdminAuditLog[]>([]);
  const [activityLoading, setActivityLoading] = React.useState(true);
  const [activityError, setActivityError] = React.useState("");

  React.useEffect(() => {
    let cancelled = false;
    void Promise.resolve()
      .then(() => {
        if (!cancelled) {
          setLoading(true);
          setError("");
        }
        return adminApi.getOverview();
      })
      .then((data) => {
        if (!cancelled) setOverview(data);
      })
      .catch((requestError: unknown) => {
        if (!cancelled) {
          setError(requestError instanceof Error ? requestError.message : "Không tải được dữ liệu tổng quan.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [retryKey]);

  React.useEffect(() => {
    let cancelled = false;
    void Promise.resolve()
      .then(() => {
        if (!cancelled) {
          setActivityLoading(true);
          setActivityError("");
        }
        return adminApi.listAuditLogs({ page: 0, size: 5 });
      })
      .then((data) => {
        if (!cancelled) setRecentActivity(data.content);
      })
      .catch((requestError: unknown) => {
        if (!cancelled) setActivityError(requestError instanceof Error ? requestError.message : "Không tải được hoạt động gần đây.");
      })
      .finally(() => {
        if (!cancelled) setActivityLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [retryKey]);

  const metrics = overview
    ? [
        {
          label: "Tài khoản",
          value: overview.totalUsers,
          note: `${numberFormatter.format(overview.enabledUsers)} hoạt động · ${numberFormatter.format(overview.disabledUsers)} đã khóa`,
          icon: Users,
        },
        {
          label: "Đang diễn ra",
          value: overview.liveMeetings,
          note: `trên ${numberFormatter.format(overview.totalMeetings)} cuộc họp`,
          icon: Activity,
        },
        {
          label: "Cuộc họp đã lên lịch",
          value: overview.scheduledMeetings,
          note: `${numberFormatter.format(overview.endedMeetings)} đã kết thúc`,
          icon: CalendarClock,
        },
        {
          label: "Bản ghi",
          value: overview.totalRecordings,
          note: "được lưu trong hệ thống",
          icon: Film,
        },
      ]
    : [];

  return (
    <section className="mx-auto w-full max-w-7xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.12em] text-admin-secondary-text">MeetSpace</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-admin-charcoal">Tổng quan hệ thống</h1>
          <p className="mt-1 text-sm text-admin-secondary-text">Tình hình tài khoản và hoạt động cuộc họp.</p>
        </div>
        <AdminButton variant="outline" onClick={() => setRetryKey((key) => key + 1)} disabled={loading}>
          <RefreshCw aria-hidden="true" className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          Làm mới
        </AdminButton>
      </div>

      {error && (
        <div role="alert" className="flex flex-col gap-3 rounded-lg border border-admin-border bg-admin-white p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-admin-secondary-text">Không tải được dữ liệu: {error}</p>
          <AdminButton size="sm" onClick={() => setRetryKey((key) => key + 1)}>Thử lại</AdminButton>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {loading && !overview ? (
          Array.from({ length: 4 }).map((_, index) => (
            <AdminCard key={`skeleton-${index}`} aria-hidden="true" className="p-5">
              <div className="h-4 w-28 animate-pulse rounded bg-admin-sage" />
              <div className="mt-5 h-8 w-20 animate-pulse rounded bg-admin-border" />
              <div className="mt-3 h-3 w-36 animate-pulse rounded bg-admin-background" />
            </AdminCard>
          ))
        ) : metrics.map((metric) => {
          const Icon = metric.icon;
          return (
            <AdminCard key={metric.label}>
              <AdminCardHeader className="flex flex-row items-start justify-between space-y-0">
                <div>
                  <p className="text-sm font-medium text-admin-secondary-text">{metric.label}</p>
                  <p className="mt-3 text-3xl font-semibold tracking-tight text-admin-charcoal">
                    {numberFormatter.format(metric.value)}
                  </p>
                </div>
                <span className="rounded-lg bg-admin-sage p-2.5 text-admin-dark-accent">
                  <Icon aria-hidden="true" className="h-5 w-5" />
                </span>
              </AdminCardHeader>
              <AdminCardContent className="-mt-3 text-xs text-admin-secondary-text">{metric.note}</AdminCardContent>
            </AdminCard>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.4fr)_minmax(18rem,0.8fr)]">
        <AdminCard>
          <AdminCardHeader>
            <AdminCardTitle>Trạng thái cuộc họp</AdminCardTitle>
            <p className="text-sm text-admin-secondary-text">Phân bố theo trạng thái hiện tại.</p>
          </AdminCardHeader>
          <AdminCardContent className="space-y-5">
            {loading && !overview ? (
              <div className="space-y-5" aria-hidden="true">
                {[0, 1, 2, 3].map((item) => <div key={item} className="h-8 animate-pulse rounded bg-admin-background" />)}
              </div>
            ) : overview ? (
              meetingStatuses.map(({ key, label }) => {
                const value = overview[key];
                const percent = overview.totalMeetings > 0 ? (value / overview.totalMeetings) * 100 : 0;
                return (
                  <div key={key}>
                    <div className="mb-2 flex items-center justify-between gap-3 text-sm">
                      <span className="text-admin-secondary-text">{label}</span>
                      <span className="font-medium tabular-nums text-admin-charcoal">{numberFormatter.format(value)}</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-admin-background">
                      <div className="h-full rounded-full bg-admin-dark-accent transition-[width]" style={{ width: `${percent}%` }} />
                    </div>
                  </div>
                );
              })
            ) : (
              <p className="text-sm text-admin-secondary-text">Chưa có dữ liệu trạng thái.</p>
            )}
          </AdminCardContent>
        </AdminCard>

        <AdminCard>
          <AdminCardHeader>
            <AdminCardTitle>Truy cập nhanh</AdminCardTitle>
            <p className="text-sm text-admin-secondary-text">Mở các khu vực quản lý.</p>
          </AdminCardHeader>
          <AdminCardContent className="space-y-2">
            <Link href="/admin/users" className="flex min-h-11 items-center justify-between rounded-lg border border-admin-border px-3 text-sm font-medium text-admin-charcoal transition-colors hover:bg-admin-sage focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-admin-dark-accent">
              <span className="flex items-center gap-3"><Users className="h-4 w-4 text-admin-dark-accent" />Tài khoản</span>
              <span aria-hidden="true" className="text-admin-secondary-text">→</span>
            </Link>
            <Link href="/admin/meetings" className="flex min-h-11 items-center justify-between rounded-lg border border-admin-border px-3 text-sm font-medium text-admin-charcoal transition-colors hover:bg-admin-sage focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-admin-dark-accent">
              <span className="flex items-center gap-3"><Video className="h-4 w-4 text-admin-dark-accent" />Cuộc họp</span>
              <span aria-hidden="true" className="text-admin-secondary-text">→</span>
            </Link>
            <Link href="/admin/recordings" className="flex min-h-11 items-center justify-between rounded-lg border border-admin-border px-3 text-sm font-medium text-admin-charcoal transition-colors hover:bg-admin-sage focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-admin-dark-accent">
              <span className="flex items-center gap-3"><Film className="h-4 w-4 text-admin-dark-accent" />Bản ghi</span>
              <span aria-hidden="true" className="text-admin-secondary-text">→</span>
            </Link>
            <div className="flex items-center gap-2 pt-2 text-xs text-admin-secondary-text">
              <CircleCheck className="h-4 w-4 text-admin-dark-accent" />
              Dữ liệu được tải trực tiếp từ hệ thống.
            </div>
          </AdminCardContent>
        </AdminCard>
      </div>

      <AdminCard>
        <AdminCardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <AdminCardTitle>Hoạt động quản trị gần đây</AdminCardTitle>
            <p className="mt-1 text-sm text-admin-secondary-text">5 thay đổi mới nhất do các Admin thực hiện.</p>
          </div>
          <Link href="/admin/audit-logs" className="inline-flex min-h-10 items-center justify-center rounded-admin-control border border-admin-border bg-admin-white px-3 text-sm font-medium text-admin-charcoal transition-colors hover:bg-admin-sage focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-admin-dark-accent">
            Mở toàn bộ nhật ký
          </Link>
        </AdminCardHeader>
        <AdminCardContent>
          {activityLoading ? (
            <div className="space-y-3" aria-label="Đang tải hoạt động quản trị">
              {[0, 1, 2].map((item) => <div key={item} className="h-12 animate-pulse rounded-lg bg-admin-background" />)}
            </div>
          ) : activityError ? (
            <p role="status" className="rounded-lg border border-admin-border bg-admin-background p-4 text-sm text-admin-secondary-text">{activityError}</p>
          ) : recentActivity.length ? (
            <ul className="divide-y divide-admin-border">
              {recentActivity.map((entry) => (
                <li key={entry.id} className="flex flex-col gap-2 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between sm:gap-5">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-admin-charcoal">
                      {entry.details || (entry.action === "USER_STATUS_CHANGED" ? "Thay đổi trạng thái tài khoản" : entry.action)}
                    </p>
                    <p className="mt-1 truncate text-xs text-admin-secondary-text">{entry.actorEmail || "Admin"} · Đối tượng {entry.targetId}</p>
                  </div>
                  <time dateTime={entry.occurredAt} className="inline-flex shrink-0 items-center gap-1.5 text-xs text-admin-secondary-text">
                    <Clock3 aria-hidden="true" className="h-3.5 w-3.5" />
                    {dateFormatter.format(new Date(entry.occurredAt))}
                  </time>
                </li>
              ))}
            </ul>
          ) : (
            <p className="rounded-lg border border-admin-border bg-admin-background p-4 text-sm text-admin-secondary-text">Chưa có hoạt động quản trị nào được ghi nhận.</p>
          )}
        </AdminCardContent>
      </AdminCard>
    </section>
  );
}
