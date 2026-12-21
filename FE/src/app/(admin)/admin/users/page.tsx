"use client";

import * as React from "react";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, RotateCcw, Search, ShieldCheck, UserRound, Users, X } from "lucide-react";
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
import { adminApi, authApi } from "@/lib/api";
import type { AdminUser, PageResponse } from "@/lib/api";

const numberFormatter = new Intl.NumberFormat("vi-VN");
const dateFormatter = new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium" });

export default function AdminUsersPage() {
  const [usersPage, setUsersPage] = React.useState<PageResponse<AdminUser> | null>(null);
  const [searchInput, setSearchInput] = React.useState("");
  const [keyword, setKeyword] = React.useState("");
  const [role, setRole] = React.useState("");
  const [enabled, setEnabled] = React.useState("");
  const [page, setPage] = React.useState(0);
  const [loading, setLoading] = React.useState(true);
  const [updatingId, setUpdatingId] = React.useState("");
  const [error, setError] = React.useState("");
  const [reloadKey, setReloadKey] = React.useState(0);
  const [currentAdminId, setCurrentAdminId] = React.useState("");
  const [pendingUser, setPendingUser] = React.useState<AdminUser | null>(null);
  const [success, setSuccess] = React.useState("");

  React.useEffect(() => {
    let cancelled = false;
    authApi.getMeStrict()
      .then((currentUser) => {
        if (!cancelled && currentUser.accountRole === "ADMIN") setCurrentAdminId(currentUser.id);
      })
      .catch(() => {
        // The Admin layout handles authentication and authorization failures.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  React.useEffect(() => {
    let cancelled = false;
    void Promise.resolve()
      .then(() => {
        if (!cancelled) {
          setLoading(true);
          setError("");
        }
        return adminApi.listUsers({
          page,
          size: 20,
          keyword,
          role: role ? role as "ADMIN" | "USER" : undefined,
          enabled: enabled === "" ? undefined : enabled === "true",
        });
      })
      .then((data) => {
        if (!cancelled) setUsersPage(data);
      })
      .catch((requestError: unknown) => {
        if (!cancelled) setError(requestError instanceof Error ? requestError.message : "Không tải được danh sách tài khoản.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [enabled, keyword, page, reloadKey, role]);

  const changeUserStatus = async (user: AdminUser) => {
    if (user.accountRole !== "USER") return;
    const nextEnabled = !user.enabled;
    setUpdatingId(user.id);
    setError("");
    setSuccess("");
    try {
      await adminApi.setUserEnabled(user.id, nextEnabled);
      setPendingUser(null);
      setSuccess(`Đã ${nextEnabled ? "mở khóa" : "khóa"} tài khoản ${user.email}.`);
      setReloadKey((key) => key + 1);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Không cập nhật được trạng thái tài khoản.");
    } finally {
      setUpdatingId("");
    }
  };

  React.useEffect(() => {
    if (!success) return;
    const timer = window.setTimeout(() => setSuccess(""), 4500);
    return () => window.clearTimeout(timer);
  }, [success]);

  React.useEffect(() => {
    if (!pendingUser) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !updatingId) setPendingUser(null);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [pendingUser, updatingId]);

  const users = usersPage?.content ?? [];

  return (
    <section className="mx-auto w-full max-w-7xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.12em] text-admin-secondary-text">Quản trị hệ thống</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-admin-charcoal">Tài khoản</h1>
          <p className="mt-1 text-sm text-admin-secondary-text">Tra cứu tài khoản và quản lý quyền truy cập.</p>
        </div>
        <div className="inline-flex items-center gap-2 self-start rounded-lg border border-admin-border bg-admin-white px-3 py-2 text-sm text-admin-secondary-text sm:self-auto">
          <Users className="h-4 w-4 text-admin-dark-accent" />
          {usersPage ? `${numberFormatter.format(usersPage.totalElements)} tài khoản` : "Đang tải…"}
        </div>
      </div>

      <AdminCard className="p-4 sm:p-5">
        <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2 xl:flex xl:flex-nowrap">
          <label className="relative block sm:col-span-2 xl:min-w-0 xl:flex-1">
            <span className="sr-only">Tìm theo tên, email hoặc mã tài khoản</span>
            <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-admin-secondary-text" />
            <AdminInput
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Tìm tên, email hoặc mã tài khoản…"
              className="pl-9"
            />
          </label>
          <label className="block xl:w-40 xl:shrink-0">
            <span className="sr-only">Lọc theo vai trò</span>
            <AdminSelect value={role} onChange={(event) => { setRole(event.target.value); setPage(0); }}>
              <option value="">Tất cả vai trò</option>
              <option value="ADMIN">Admin</option>
              <option value="USER">Người dùng</option>
            </AdminSelect>
          </label>
          <label className="block xl:w-40 xl:shrink-0">
            <span className="sr-only">Lọc theo trạng thái</span>
            <AdminSelect value={enabled} onChange={(event) => { setEnabled(event.target.value); setPage(0); }}>
              <option value="">Tất cả trạng thái</option>
              <option value="true">Đang hoạt động</option>
              <option value="false">Đã khóa</option>
            </AdminSelect>
          </label>
          <div className="flex items-center justify-end gap-2 sm:col-span-2 xl:shrink-0">
            <AdminButton
              variant="outline"
              onClick={() => {
                setSearchInput("");
                setKeyword("");
                setRole("");
                setEnabled("");
                setPage(0);
              }}
            >
              <RotateCcw aria-hidden="true" className="h-4 w-4" />
              Xóa bộ lọc
            </AdminButton>
            <AdminButton onClick={() => { setKeyword(searchInput.trim()); setPage(0); }}>
              <Search aria-hidden="true" className="h-4 w-4" />
              Tìm
            </AdminButton>
          </div>
        </div>
      </AdminCard>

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
              <AdminTableHeader>Tài khoản</AdminTableHeader>
              <AdminTableHeader>Vai trò</AdminTableHeader>
              <AdminTableHeader>Trạng thái</AdminTableHeader>
              <AdminTableHeader>Ngày tạo</AdminTableHeader>
              <AdminTableHeader className="text-right">Thao tác</AdminTableHeader>
            </AdminTableRow>
          </AdminTableHead>
          <AdminTableBody>
            {loading && users.length === 0 ? (
              Array.from({ length: 6 }).map((_, index) => (
                <AdminTableRow key={`loading-${index}`} aria-hidden="true">
                  <AdminTableCell colSpan={5}>
                    <div className="h-5 w-full max-w-md animate-pulse rounded bg-admin-background" />
                  </AdminTableCell>
                </AdminTableRow>
              ))
            ) : users.length > 0 ? (
              users.map((user) => (
                <AdminTableRow key={user.id}>
                  <AdminTableCell>
                    <div className="min-w-48">
                      <Link href={`/admin/users/${encodeURIComponent(user.id)}`} className="font-medium text-admin-charcoal underline-offset-4 hover:text-admin-dark-accent hover:underline focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-admin-dark-accent">
                        {user.fullName || "Chưa có tên"}
                      </Link>
                      <p className="mt-0.5 text-xs text-admin-secondary-text">{user.email}</p>
                      {user.id === currentAdminId && (
                        <AdminBadge variant="neutral" className="mt-2">Bạn · tài khoản Admin hiện tại</AdminBadge>
                      )}
                    </div>
                  </AdminTableCell>
                  <AdminTableCell>
                    <AdminBadge variant={user.accountRole === "ADMIN" ? "dark" : "sage"}>
                      {user.accountRole === "ADMIN" ? <ShieldCheck className="mr-1.5 h-3.5 w-3.5" /> : <UserRound className="mr-1.5 h-3.5 w-3.5" />}
                      {user.accountRole === "ADMIN" ? "Admin" : "Người dùng"}
                    </AdminBadge>
                  </AdminTableCell>
                  <AdminTableCell>
                    <AdminBadge variant={user.enabled ? "sage" : "neutral"}>
                      <span className={`mr-1.5 h-1.5 w-1.5 rounded-full ${user.enabled ? "bg-admin-dark-accent" : "bg-admin-secondary-text"}`} />
                      {user.enabled ? "Hoạt động" : "Đã khóa"}
                    </AdminBadge>
                  </AdminTableCell>
                  <AdminTableCell className="whitespace-nowrap text-sm text-admin-secondary-text">
                    {user.createdAt ? dateFormatter.format(new Date(user.createdAt)) : "—"}
                  </AdminTableCell>
                  <AdminTableCell>
                    <div className="flex min-w-64 justify-end gap-2">
                      {user.accountRole === "ADMIN" ? (
                        <AdminBadge variant="neutral">
                          {user.id === currentAdminId ? "Admin của bạn · chỉ xem" : "Admin · chỉ xem"}
                        </AdminBadge>
                      ) : (
                        <AdminButton
                          size="sm"
                          variant={user.enabled ? "destructive" : "secondary"}
                          disabled={updatingId === user.id}
                          onClick={() => setPendingUser(user)}
                        >
                          {updatingId === user.id ? "Đang lưu…" : user.enabled ? "Khóa" : "Mở khóa"}
                        </AdminButton>
                      )}
                    </div>
                  </AdminTableCell>
                </AdminTableRow>
              ))
            ) : (
              <AdminTableRow>
                <AdminTableCell colSpan={5} className="py-12 text-center">
                  <p className="text-sm font-medium text-admin-charcoal">Không tìm thấy tài khoản</p>
                  <p className="mt-1 text-xs text-admin-secondary-text">Thử thay đổi từ khóa hoặc bộ lọc.</p>
                </AdminTableCell>
              </AdminTableRow>
            )}
          </AdminTableBody>
        </AdminTable>
      </AdminTableContainer>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-admin-secondary-text">
          {usersPage && users.length > 0
            ? `Hiển thị ${numberFormatter.format(page * usersPage.size + 1)}–${numberFormatter.format(page * usersPage.size + users.length)} trong ${numberFormatter.format(usersPage.totalElements)}`
            : ""}
        </p>
        <div className="flex items-center justify-end gap-2">
          <AdminButton variant="outline" size="sm" disabled={loading || page <= 0} onClick={() => setPage((value) => Math.max(0, value - 1))}>
            Trước
          </AdminButton>
          <span className="min-w-20 text-center text-xs tabular-nums text-admin-secondary-text">
            Trang {usersPage ? usersPage.page + 1 : page + 1} / {usersPage ? Math.max(1, usersPage.totalPages) : 1}
          </span>
          <AdminButton variant="outline" size="sm" disabled={loading || !usersPage || usersPage.last} onClick={() => setPage((value) => value + 1)}>
            Tiếp
          </AdminButton>
        </div>
      </div>

      {success && (
        <div role="status" className="fixed bottom-5 right-5 z-40 flex max-w-sm items-start gap-3 rounded-xl border border-admin-border bg-admin-white p-4 shadow-admin-card">
          <CheckCircle2 aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-admin-dark-accent" />
          <p className="flex-1 text-sm text-admin-charcoal">{success}</p>
          <button type="button" aria-label="Đóng thông báo" onClick={() => setSuccess("")} className="cursor-pointer rounded-md p-1 text-admin-secondary-text hover:bg-admin-sage hover:text-admin-charcoal focus-visible:outline-2 focus-visible:outline-admin-dark-accent"><X className="h-4 w-4" /></button>
        </div>
      )}

      {pendingUser && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-admin-charcoal/40 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget && !updatingId) setPendingUser(null); }}>
          <section role="alertdialog" aria-modal="true" aria-labelledby="deactivate-title" aria-describedby="deactivate-description" className="w-full max-w-md rounded-2xl border border-admin-border bg-admin-white p-6 shadow-admin-card">
            <div className="flex items-start gap-4">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-admin-sage text-admin-dark-accent"><AlertTriangle aria-hidden="true" className="h-5 w-5" /></span>
              <div>
                <h2 id="deactivate-title" className="text-lg font-semibold text-admin-charcoal">{pendingUser.enabled ? "Khóa tài khoản?" : "Mở khóa tài khoản?"}</h2>
                <p id="deactivate-description" className="mt-2 text-sm leading-6 text-admin-secondary-text">{pendingUser.enabled ? <>Tài khoản <span className="font-medium text-admin-charcoal">{pendingUser.email}</span> sẽ không thể đăng nhập sau khi khóa.</> : <>Cho phép tài khoản <span className="font-medium text-admin-charcoal">{pendingUser.email}</span> đăng nhập trở lại.</>}</p>
              </div>
            </div>
            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <AdminButton variant="outline" disabled={Boolean(updatingId)} onClick={() => setPendingUser(null)}>Hủy</AdminButton>
              <AdminButton variant={pendingUser.enabled ? "destructive" : "primary"} disabled={Boolean(updatingId)} onClick={() => void changeUserStatus(pendingUser)}>{updatingId === pendingUser.id ? "Đang lưu…" : pendingUser.enabled ? "Khóa tài khoản" : "Mở khóa tài khoản"}</AdminButton>
            </div>
          </section>
        </div>
      )}
    </section>
  );
}
