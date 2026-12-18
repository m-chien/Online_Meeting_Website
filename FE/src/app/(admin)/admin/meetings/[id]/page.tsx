"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, CalendarClock, Video } from "lucide-react";
import { useParams } from "next/navigation";
import { AdminBadge, AdminCard, AdminCardContent, AdminCardHeader, AdminCardTitle } from "@/components/admin";
import { adminApi } from "@/lib/api";
import type { AdminMeeting } from "@/lib/api";

const dateFormatter = new Intl.DateTimeFormat("vi-VN", { dateStyle: "long", timeStyle: "short" });
const statusLabels: Record<AdminMeeting["status"], string> = {
  SCHEDULED: "Đã lên lịch",
  LIVE: "Đang diễn ra",
  ENDED: "Đã kết thúc",
  CANCELLED: "Đã hủy",
};

export default function AdminMeetingDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [meeting, setMeeting] = React.useState<AdminMeeting | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");

  React.useEffect(() => {
    let cancelled = false;
    adminApi.getMeeting(id)
      .then((data) => {
        if (!cancelled) setMeeting(data);
      })
      .catch((requestError: unknown) => {
        if (!cancelled) setError(requestError instanceof Error ? requestError.message : "Không tải được cuộc họp.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  return (
    <section className="mx-auto w-full max-w-4xl space-y-6">
      <Link href="/admin/meetings" className="inline-flex items-center gap-2 rounded-md text-sm font-medium text-admin-secondary-text hover:text-admin-charcoal focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-admin-dark-accent">
        <ArrowLeft aria-hidden="true" className="h-4 w-4" />
        Trở về danh sách
      </Link>
      <div>
        <p className="text-xs font-medium uppercase tracking-[0.12em] text-admin-secondary-text">Quản trị hệ thống</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-admin-charcoal">Chi tiết cuộc họp</h1>
      </div>

      {loading ? (
        <AdminCard aria-hidden="true" className="space-y-4 p-6">
          <div className="h-5 w-56 animate-pulse rounded bg-admin-sage" />
          <div className="h-4 w-40 animate-pulse rounded bg-admin-background" />
          <div className="h-24 animate-pulse rounded-lg bg-admin-background" />
        </AdminCard>
      ) : error ? (
        <div role="alert" className="rounded-lg border border-admin-border bg-admin-white p-5 text-sm text-admin-secondary-text">{error}</div>
      ) : meeting ? (
        <AdminCard>
          <AdminCardHeader className="flex flex-col gap-4 border-b border-admin-border sm:flex-row sm:items-start sm:justify-between">
            <div>
              <AdminCardTitle className="text-lg">{meeting.title || "Cuộc họp chưa có tiêu đề"}</AdminCardTitle>
              <p className="mt-1 font-mono text-sm text-admin-secondary-text">{meeting.meetingCode}</p>
            </div>
            <AdminBadge variant={meeting.status === "LIVE" ? "dark" : meeting.status === "SCHEDULED" ? "sage" : "neutral"}>
              {statusLabels[meeting.status]}
            </AdminBadge>
          </AdminCardHeader>
          <AdminCardContent className="grid grid-cols-1 gap-5 pt-5 sm:grid-cols-2">
            <DetailItem label="Mã cuộc họp" value={meeting.id} />
            <DetailItem label="Loại cuộc họp" value={meeting.meetingType === "SCHEDULED" ? "Đã lên lịch" : "Tức thì"} />
            <DetailItem label="Host" value={meeting.hostName || "Không rõ host"} />
            <DetailItem label="Email host" value={meeting.hostEmail || "—"} />
            <DetailItem label="Tầm nhìn" value={meeting.visibility} />
            <DetailItem label="Khóa phòng" value={meeting.locked ? "Đã khóa" : "Đang mở"} />
            <DetailItem label="Bắt đầu theo lịch" value={formatDate(meeting.scheduledStartAt)} icon={<CalendarClock className="h-4 w-4" />} />
            <DetailItem label="Kết thúc theo lịch" value={formatDate(meeting.scheduledEndAt)} />
            <DetailItem label="Thời điểm bắt đầu" value={formatDate(meeting.startedAt)} icon={<Video className="h-4 w-4" />} />
            <DetailItem label="Thời điểm kết thúc" value={formatDate(meeting.endedAt)} />
            <DetailItem label="Ngày tạo" value={formatDate(meeting.createdAt)} />
            <DetailItem label="Cập nhật lần cuối" value={formatDate(meeting.updatedAt)} />
            {meeting.description && <DetailItem label="Mô tả" value={meeting.description} className="sm:col-span-2" />}
          </AdminCardContent>
        </AdminCard>
      ) : null}
    </section>
  );
}

function formatDate(value?: string) {
  return value ? dateFormatter.format(new Date(value)) : "—";
}

function DetailItem({ label, value, icon, className }: { label: string; value: string; icon?: React.ReactNode; className?: string }) {
  return (
    <div className={`min-w-0 space-y-1 ${className ?? ""}`}>
      <p className="text-xs font-medium text-admin-secondary-text">{label}</p>
      <p className="flex items-start gap-2 break-words text-sm font-medium text-admin-charcoal">
        {icon && <span className="mt-0.5 shrink-0 text-admin-dark-accent">{icon}</span>}{value}
      </p>
    </div>
  );
}
