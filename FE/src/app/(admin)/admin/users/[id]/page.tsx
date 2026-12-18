"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, Mail, ShieldCheck, UserRound } from "lucide-react";
import { useParams } from "next/navigation";
import { AdminBadge, AdminCard, AdminCardContent, AdminCardHeader, AdminCardTitle } from "@/components/admin";
import { adminApi } from "@/lib/api";
import type { AdminUser } from "@/lib/api";

const dateFormatter = new Intl.DateTimeFormat("vi-VN", { dateStyle: "long", timeStyle: "short" });

export default function AdminUserDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [user, setUser] = React.useState<AdminUser | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");

  React.useEffect(() => {
    let cancelled = false;
    adminApi.getUser(id)
      .then((data) => {
        if (!cancelled) setUser(data);
      })
      .catch((requestError: unknown) => {
        if (!cancelled) setError(requestError instanceof Error ? requestError.message : "Không tải được tài khoản.");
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
      <Link href="/admin/users" className="inline-flex items-center gap-2 rounded-md text-sm font-medium text-admin-secondary-text hover:text-admin-charcoal focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-admin-dark-accent">
        <ArrowLeft aria-hidden="true" className="h-4 w-4" />
        Trở về danh sách
      </Link>

      <div>
        <p className="text-xs font-medium uppercase tracking-[0.12em] text-admin-secondary-text">Quản trị hệ thống</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-admin-charcoal">Chi tiết tài khoản</h1>
      </div>

      {loading ? (
        <AdminCard aria-hidden="true" className="space-y-4 p-6">
          <div className="h-5 w-44 animate-pulse rounded bg-admin-sage" />
          <div className="h-4 w-64 animate-pulse rounded bg-admin-background" />
          <div className="h-20 animate-pulse rounded-lg bg-admin-background" />
        </AdminCard>
      ) : error ? (
        <div role="alert" className="rounded-lg border border-admin-border bg-admin-white p-5 text-sm text-admin-secondary-text">{error}</div>
      ) : user ? (
        <AdminCard>
          <AdminCardHeader className="flex flex-col gap-4 border-b border-admin-border sm:flex-row sm:items-start sm:justify-between">
            <div>
              <AdminCardTitle className="text-lg">{user.fullName || "Chưa có tên"}</AdminCardTitle>
              <p className="mt-1 flex items-center gap-2 text-sm text-admin-secondary-text"><Mail className="h-4 w-4" />{user.email}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <AdminBadge variant={user.accountRole === "ADMIN" ? "dark" : "sage"}>
                {user.accountRole === "ADMIN" ? <ShieldCheck className="mr-1.5 h-3.5 w-3.5" /> : <UserRound className="mr-1.5 h-3.5 w-3.5" />}
                {user.accountRole === "ADMIN" ? "Admin" : "Người dùng"}
              </AdminBadge>
              <AdminBadge variant={user.enabled ? "sage" : "neutral"}>{user.enabled ? "Hoạt động" : "Đã khóa"}</AdminBadge>
            </div>
          </AdminCardHeader>
          <AdminCardContent className="grid grid-cols-1 gap-5 pt-5 sm:grid-cols-2">
            <DetailItem label="Mã tài khoản" value={user.id} />
            <DetailItem label="Vai trò" value={user.accountRole} />
            <DetailItem label="Trạng thái" value={user.enabled ? "Đang hoạt động" : "Đã khóa"} />
            <DetailItem label="Ngày tạo" value={user.createdAt ? dateFormatter.format(new Date(user.createdAt)) : "—"} />
            <DetailItem label="Cập nhật lần cuối" value={user.updatedAt ? dateFormatter.format(new Date(user.updatedAt)) : "—"} />
          </AdminCardContent>
        </AdminCard>
      ) : null}

      <div>
        <Link href="/admin/users" className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-admin-border bg-admin-white px-4 text-sm font-medium text-admin-charcoal transition-colors hover:border-admin-accent-hover hover:bg-admin-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-admin-dark-accent">
          <ArrowLeft className="h-4 w-4" />Danh sách tài khoản
        </Link>
      </div>
    </section>
  );
}

function DetailItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 space-y-1">
      <p className="text-xs font-medium text-admin-secondary-text">{label}</p>
      <p className="break-words text-sm font-medium text-admin-charcoal">{value}</p>
    </div>
  );
}
