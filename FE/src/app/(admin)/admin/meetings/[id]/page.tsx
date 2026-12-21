"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CalendarClock,
  Check,
  ClipboardCopy,
  Clock3,
  LockKeyhole,
  ShieldCheck,
  UserRound,
  Video,
} from "lucide-react";
import {
  AdminBadge,
  AdminButton,
  AdminCard,
  AdminCardContent,
  AdminCardDescription,
  AdminCardHeader,
  AdminCardTitle,
} from "@/components/admin";
import { adminApi } from "@/lib/api";
import type { AdminMeeting } from "@/lib/api";

const dateFormatter = new Intl.DateTimeFormat("vi-VN", { dateStyle: "long", timeStyle: "short" });
const timeFormatter = new Intl.DateTimeFormat("vi-VN", { hour: "2-digit", minute: "2-digit" });

const statusLabels: Record<AdminMeeting["status"], string> = {
  SCHEDULED: "Đã lên lịch",
  LIVE: "Đang diễn ra",
  ENDED: "Đã kết thúc",
  CANCELLED: "Đã hủy",
};

function statusVariant(status: AdminMeeting["status"]) {
  if (status === "LIVE") return "dark" as const;
  if (status === "SCHEDULED") return "sage" as const;
  return "neutral" as const;
}

export default function AdminMeetingDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [meeting, setMeeting] = React.useState<AdminMeeting | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");
  const [copied, setCopied] = React.useState(false);

  const loadMeeting = React.useCallback(() => {
    let cancelled = false;
    setLoading(true);
    setError("");

    adminApi
      .getMeeting(id)
      .then((data) => {
        if (!cancelled) setMeeting(data);
      })
      .catch((requestError: unknown) => {
        if (!cancelled) {
          setError(requestError instanceof Error ? requestError.message : "Không tải được cuộc họp.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [id]);

  React.useEffect(() => loadMeeting(), [loadMeeting]);

  const copyMeetingCode = async () => {
    if (!meeting?.meetingCode || !navigator.clipboard) return;
    try {
      await navigator.clipboard.writeText(meeting.meetingCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section className="mx-auto w-full max-w-5xl space-y-5 sm:space-y-6">
      <Link
        href="/admin/meetings"
        className="inline-flex min-h-10 items-center gap-2 rounded-admin-control px-1 text-sm font-medium text-admin-secondary-text transition-colors hover:text-admin-charcoal focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-admin-dark-accent"
      >
        <ArrowLeft aria-hidden="true" className="h-4 w-4" />
        Trở về danh sách cuộc họp
      </Link>

      {loading ? (
        <MeetingDetailSkeleton />
      ) : error ? (
        <AdminCard role="alert" className="p-5 sm:p-6">
          <AdminCardTitle>Không thể tải cuộc họp</AdminCardTitle>
          <AdminCardDescription className="mt-2">{error}</AdminCardDescription>
          <AdminButton className="mt-5" variant="outline" onClick={loadMeeting}>
            Tải lại
          </AdminButton>
        </AdminCard>
      ) : meeting ? (
        <MeetingDetail meeting={meeting} copied={copied} onCopyCode={copyMeetingCode} />
      ) : null}
    </section>
  );
}

function MeetingDetail({
  meeting,
  copied,
  onCopyCode,
}: {
  meeting: AdminMeeting;
  copied: boolean;
  onCopyCode: () => void;
}) {
  const isScheduled = meeting.meetingType === "SCHEDULED";
  const primaryDate = meeting.scheduledStartAt || meeting.startedAt || meeting.createdAt;

  return (
    <>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.12em] text-admin-secondary-text">
            Quản trị hệ thống / cuộc họp
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-admin-charcoal">Chi tiết cuộc họp</h1>
        </div>
        <p className="text-xs text-admin-secondary-text">Cập nhật {formatDate(meeting.updatedAt)}</p>
      </div>

      <AdminCard className="overflow-hidden">
        <AdminCardHeader className="gap-5 border-b border-admin-border bg-admin-background sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <AdminBadge variant={statusVariant(meeting.status)}>{statusLabels[meeting.status]}</AdminBadge>
              <span className="text-xs font-medium text-admin-secondary-text">
                {isScheduled ? "Cuộc họp đã lên lịch" : "Cuộc họp tức thì"}
              </span>
            </div>
            <AdminCardTitle className="mt-3 text-xl leading-7 sm:text-2xl">
              {meeting.title || "Cuộc họp chưa có tiêu đề"}
            </AdminCardTitle>
            {meeting.description ? (
              <AdminCardDescription className="mt-2 max-w-3xl">{meeting.description}</AdminCardDescription>
            ) : (
              <AdminCardDescription className="mt-2">Chưa có mô tả cho cuộc họp này.</AdminCardDescription>
            )}
          </div>
          <div className="flex shrink-0 flex-col gap-1.5 rounded-admin-control border border-admin-border bg-admin-white p-3 sm:min-w-48">
            <span className="text-xs font-medium text-admin-secondary-text">Mã tham gia</span>
            <div className="flex items-center justify-between gap-2">
              <code className="min-w-0 truncate font-mono text-sm font-semibold text-admin-charcoal">
                {meeting.meetingCode}
              </code>
              <AdminButton
                aria-label="Sao chép mã cuộc họp"
                title="Sao chép mã cuộc họp"
                size="icon"
                variant="ghost"
                onClick={onCopyCode}
              >
                {copied ? <Check aria-hidden="true" className="h-4 w-4" /> : <ClipboardCopy aria-hidden="true" className="h-4 w-4" />}
              </AdminButton>
            </div>
            <span className="text-xs text-admin-secondary-text">{copied ? "Đã sao chép mã" : "Dùng để tra cứu hoặc hỗ trợ"}</span>
          </div>
        </AdminCardHeader>

        <AdminCardContent className="grid gap-3 py-5 sm:grid-cols-3 sm:py-6">
          <PriorityMetric
            icon={<CalendarClock aria-hidden="true" className="h-4 w-4" />}
            label={isScheduled ? "Bắt đầu theo lịch" : "Thời điểm chính"}
            value={formatDate(primaryDate)}
            detail={isScheduled ? "Phòng mở tự động theo lịch" : "Thời điểm được ghi nhận gần nhất"}
          />
          <PriorityMetric
            icon={<Clock3 aria-hidden="true" className="h-4 w-4" />}
            label={isScheduled ? "Kết thúc theo lịch" : "Trạng thái phiên"}
            value={isScheduled ? formatDate(meeting.scheduledEndAt) : statusLabels[meeting.status]}
            detail={isScheduled ? "Phòng tự đóng khi hết giờ" : meeting.endedAt ? `Kết thúc ${formatTime(meeting.endedAt)}` : "Theo dõi theo thời gian thực"}
          />
          <PriorityMetric
            icon={<UserRound aria-hidden="true" className="h-4 w-4" />}
            label="Người tổ chức"
            value={meeting.hostName || "Chưa xác định"}
            detail={meeting.hostEmail || "Không có email liên hệ"}
          />
        </AdminCardContent>
      </AdminCard>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.45fr)_minmax(18rem,0.85fr)]">
        <AdminCard>
          <AdminCardHeader className="border-b border-admin-border">
            <AdminCardTitle>Tiến trình cuộc họp</AdminCardTitle>
            <AdminCardDescription>Những mốc thời gian quan trọng của phiên họp.</AdminCardDescription>
          </AdminCardHeader>
          <AdminCardContent className="pt-2">
            <TimelineRow
              icon={<CalendarClock aria-hidden="true" className="h-4 w-4" />}
              label="Được tạo"
              value={formatDate(meeting.createdAt)}
              isLast={!isScheduled && !meeting.startedAt && !meeting.endedAt}
            />
            {isScheduled && (
              <TimelineRow
                icon={<CalendarClock aria-hidden="true" className="h-4 w-4" />}
                label="Đã hẹn bắt đầu"
                value={formatDate(meeting.scheduledStartAt)}
                isLast={!meeting.startedAt && !meeting.endedAt}
              />
            )}
            {meeting.startedAt && (
              <TimelineRow
                icon={<Video aria-hidden="true" className="h-4 w-4" />}
                label="Bắt đầu thực tế"
                value={formatDate(meeting.startedAt)}
                isLast={!meeting.endedAt}
              />
            )}
            {meeting.endedAt && (
              <TimelineRow
                icon={<Clock3 aria-hidden="true" className="h-4 w-4" />}
                label="Kết thúc thực tế"
                value={formatDate(meeting.endedAt)}
                isLast
              />
            )}
          </AdminCardContent>
        </AdminCard>

        <div className="space-y-5">
          <AdminCard>
            <AdminCardHeader className="border-b border-admin-border">
              <AdminCardTitle>Quyền truy cập</AdminCardTitle>
              <AdminCardDescription>Các điều kiện vào phòng hiện tại.</AdminCardDescription>
            </AdminCardHeader>
            <AdminCardContent className="space-y-3 pt-5">
              <AccessItem
                icon={<ShieldCheck aria-hidden="true" className="h-4 w-4" />}
                label="Hiển thị"
                value={visibilityLabel(meeting.visibility)}
              />
              <AccessItem
                icon={<LockKeyhole aria-hidden="true" className="h-4 w-4" />}
                label="Trạng thái phòng"
                value={meeting.locked ? "Đã khóa, chặn người vào mới" : "Đang mở để tham gia"}
              />
            </AdminCardContent>
          </AdminCard>

          <AdminCard>
            <AdminCardHeader className="border-b border-admin-border">
              <AdminCardTitle>Thông tin kỹ thuật</AdminCardTitle>
            </AdminCardHeader>
            <AdminCardContent className="space-y-3 pt-5">
              <TechnicalItem label="ID cuộc họp" value={meeting.id} />
              <TechnicalItem label="Loại" value={isScheduled ? "Đã lên lịch" : "Tức thì"} />
              <TechnicalItem label="Cập nhật" value={formatDate(meeting.updatedAt)} />
            </AdminCardContent>
          </AdminCard>
        </div>
      </div>
    </>
  );
}

function PriorityMetric({ icon, label, value, detail }: { icon: React.ReactNode; label: string; value: string; detail: string }) {
  return (
    <div className="rounded-admin-control border border-admin-border bg-admin-white p-4">
      <div className="flex items-center gap-2 text-admin-dark-accent">
        {icon}
        <p className="text-xs font-medium text-admin-secondary-text">{label}</p>
      </div>
      <p className="mt-3 text-sm font-semibold text-admin-charcoal">{value}</p>
      <p className="mt-1 text-xs text-admin-secondary-text">{detail}</p>
    </div>
  );
}

function TimelineRow({ icon, label, value, isLast = false }: { icon: React.ReactNode; label: string; value: string; isLast?: boolean }) {
  return (
    <div className="relative flex gap-3 py-3 first:pt-4 last:pb-4">
      {!isLast && <span aria-hidden="true" className="absolute left-[0.8125rem] top-10 h-[calc(100%-1.25rem)] w-px bg-admin-border" />}
      <span className="relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-admin-sage text-admin-dark-accent">{icon}</span>
      <div className="min-w-0 pt-0.5">
        <p className="text-sm font-medium text-admin-charcoal">{label}</p>
        <p className="mt-0.5 text-xs text-admin-secondary-text">{value}</p>
      </div>
    </div>
  );
}

function AccessItem({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex gap-3 rounded-admin-control border border-admin-border bg-admin-background p-3">
      <span className="mt-0.5 shrink-0 text-admin-dark-accent">{icon}</span>
      <div>
        <p className="text-xs font-medium text-admin-secondary-text">{label}</p>
        <p className="mt-0.5 text-sm font-medium text-admin-charcoal">{value}</p>
      </div>
    </div>
  );
}

function TechnicalItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="space-y-1">
      <p className="text-xs font-medium text-admin-secondary-text">{label}</p>
      <p className="break-all font-mono text-xs font-medium text-admin-charcoal">{value}</p>
    </div>
  );
}

function MeetingDetailSkeleton() {
  return (
    <div aria-hidden="true" className="space-y-5">
      <div className="h-14 w-72 animate-pulse rounded-admin-control bg-admin-sage" />
      <AdminCard className="space-y-5 p-5 sm:p-6">
        <div className="h-6 w-3/5 animate-pulse rounded bg-admin-sage" />
        <div className="h-4 w-2/5 animate-pulse rounded bg-admin-background" />
        <div className="grid gap-3 sm:grid-cols-3">
          {[0, 1, 2].map((item) => <div key={item} className="h-24 animate-pulse rounded-admin-control bg-admin-background" />)}
        </div>
      </AdminCard>
      <div className="grid gap-5 lg:grid-cols-2">
        {[0, 1].map((item) => <AdminCard key={item} className="h-56 animate-pulse bg-admin-background" />)}
      </div>
    </div>
  );
}

function formatDate(value?: string) {
  return value ? dateFormatter.format(new Date(value)) : "Chưa có dữ liệu";
}

function formatTime(value?: string) {
  return value ? timeFormatter.format(new Date(value)) : "—";
}

function visibilityLabel(value: AdminMeeting["visibility"]) {
  if (value === "PUBLIC") return "Công khai";
  if (value === "RESTRICTED") return "Hạn chế theo quyền";
  return "Ai có liên kết đều có thể vào";
}
