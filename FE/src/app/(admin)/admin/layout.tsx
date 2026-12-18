"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  LayoutDashboard,
  LogOut,
  Menu,
  MonitorPlay,
  PanelLeftClose,
  PanelLeftOpen,
  Users,
  Video,
  X,
} from "lucide-react";
import { MeetSpaceLogo } from "@/components/ui/brand-icons";
import { AdminButton } from "@/components/admin";
import { authApi } from "@/lib/api";
import { cn } from "@/lib/utils";

const adminNavigation = [
  { label: "Tổng quan", href: "/admin", icon: LayoutDashboard },
  { label: "Tài khoản", href: "/admin/users", icon: Users },
  { label: "Cuộc họp", href: "/admin/meetings", icon: Video },
  { label: "Bản ghi", href: "/admin/recordings", icon: MonitorPlay },
  { label: "Nhật ký quản trị", href: "/admin/audit-logs", icon: Activity },
];

function AdminSidebar({ onNavigate, collapsed = false, onToggleCollapse }: { onNavigate?: () => void; collapsed?: boolean; onToggleCollapse?: () => void }) {
  const pathname = usePathname();

  return (
    <div className="flex h-full flex-col bg-admin-white text-admin-charcoal">
      <div className={cn("flex h-16 items-center border-b border-admin-border", collapsed ? "justify-center px-2" : "gap-3 px-5")}>
        <MeetSpaceLogo className="h-8 w-8" />
        {!collapsed && <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold tracking-tight">MeetSpace</p>
          <p className="text-[11px] font-medium text-admin-secondary-text">Quản trị hệ thống</p>
        </div>}
      </div>

      <nav aria-label="Điều hướng quản trị" className={cn("flex-1 space-y-1 py-5", collapsed ? "px-2" : "px-3")}>
        {adminNavigation.map(({ label, href, icon: Icon }) => {
          const active = href === "/admin" ? pathname === href : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              title={collapsed ? label : undefined}
              aria-label={collapsed ? label : undefined}
              className={cn(
                "flex min-h-10 items-center rounded-lg text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-admin-dark-accent",
                collapsed ? "justify-center px-2" : "gap-3 px-3",
                active
                  ? "bg-admin-sage text-admin-charcoal"
                  : "text-admin-secondary-text hover:bg-admin-background hover:text-admin-charcoal"
              )}
            >
              <Icon aria-hidden="true" className="h-[18px] w-[18px] shrink-0" strokeWidth={1.8} />
              {!collapsed && <span>{label}</span>}
            </Link>
          );
        })}
      </nav>

      {onToggleCollapse && (
        <div className="flex justify-end border-t border-admin-border p-3">
          <button type="button" onClick={onToggleCollapse} aria-label={collapsed ? "Mở rộng thanh điều hướng" : "Thu nhỏ thanh điều hướng"} title={collapsed ? "Mở rộng" : "Thu nhỏ"} className="cursor-pointer rounded-md p-2 text-admin-secondary-text transition-colors hover:bg-admin-sage hover:text-admin-charcoal focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-admin-dark-accent">
            {collapsed ? <PanelLeftOpen aria-hidden="true" className="h-4 w-4" /> : <PanelLeftClose aria-hidden="true" className="h-4 w-4" />}
          </button>
        </div>
      )}

    </div>
  );
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [mobileNavigationOpen, setMobileNavigationOpen] = React.useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = React.useState(false);
  const [adminAccess, setAdminAccess] = React.useState<"checking" | "allowed" | "error">("checking");
  const [authRetry, setAuthRetry] = React.useState(0);
  const [loggingOut, setLoggingOut] = React.useState(false);

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await authApi.logout();
    } catch {
      // authApi.logout clears the local access token even when the request fails.
    } finally {
      router.replace("/login");
    }
  };

  React.useEffect(() => {
    let cancelled = false;
    authApi.getMeStrict()
      .then((user) => {
        if (cancelled) return;
        if (user.accountRole === "ADMIN") {
          setAdminAccess("allowed");
          return;
        }
        router.replace("/dashboard");
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        const message = error instanceof Error ? error.message : "";
        if (message.includes("401")) {
          router.replace("/login");
          return;
        }
        if (message.includes("403")) {
          router.replace("/dashboard");
          return;
        }
        setAdminAccess("error");
      });

    return () => {
      cancelled = true;
    };
  }, [authRetry, router]);

  React.useEffect(() => {
    if (!mobileNavigationOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileNavigationOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mobileNavigationOpen]);

  return (
    <>
    <div inert={adminAccess !== "allowed"} className="min-h-screen bg-admin-background font-admin text-admin-charcoal md:flex">
      <aside className={cn("hidden shrink-0 border-r border-admin-border transition-[width] duration-200 md:block", sidebarCollapsed ? "w-20" : "w-64")}>
        <div className="sticky top-0 h-screen">
          <AdminSidebar collapsed={sidebarCollapsed} onToggleCollapse={() => setSidebarCollapsed((value) => !value)} />
        </div>
      </aside>

      {mobileNavigationOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <button
            type="button"
            aria-label="Đóng điều hướng"
            onClick={() => setMobileNavigationOpen(false)}
            className="absolute inset-0 cursor-default bg-admin-charcoal/40"
          />
          <aside className="relative h-full w-[min(18rem,85vw)] border-r border-admin-border shadow-xl">
            <button
              type="button"
              aria-label="Đóng menu"
              onClick={() => setMobileNavigationOpen(false)}
            className="absolute right-3 top-4 z-10 cursor-pointer rounded-md p-2 text-admin-secondary-text hover:bg-admin-sage hover:text-admin-charcoal focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-admin-dark-accent"
            >
              <X className="h-5 w-5" />
            </button>
            <AdminSidebar onNavigate={() => setMobileNavigationOpen(false)} />
          </aside>
        </div>
      )}

      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-admin-border bg-admin-white px-4 sm:px-6">
          <button
            type="button"
            aria-label="Mở điều hướng"
            aria-expanded={mobileNavigationOpen}
            onClick={() => setMobileNavigationOpen(true)}
            className="cursor-pointer rounded-md p-2 text-admin-secondary-text hover:bg-admin-sage hover:text-admin-charcoal focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-admin-dark-accent md:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">Admin Dashboard</p>
          </div>
          <AdminButton variant="ghost" size="sm" onClick={() => void handleLogout()} disabled={loggingOut} aria-label="Đăng xuất khỏi khu vực quản trị" className="hover:bg-red-100 hover:text-red-800">
            <LogOut aria-hidden="true" className="h-4 w-4" />
            <span className="hidden sm:inline">{loggingOut ? "Đang đăng xuất…" : "Đăng xuất"}</span>
          </AdminButton>
          <span className="rounded-full border border-admin-border bg-admin-background px-3 py-1 text-xs font-medium text-admin-dark-accent">
            Admin
          </span>
        </header>

        <main aria-hidden={adminAccess !== "allowed"} className="w-full flex-1 px-4 py-6 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
    {adminAccess !== "allowed" && (
      <div className="fixed inset-0 z-[100] grid place-items-center bg-admin-background px-4 font-admin text-admin-charcoal">
        {adminAccess === "checking" ? (
          <p role="status" className="rounded-lg border border-admin-border bg-admin-white px-5 py-4 text-sm text-admin-secondary-text">
            Đang xác thực quyền quản trị…
          </p>
        ) : (
          <section className="w-full max-w-md rounded-xl border border-admin-border bg-admin-white p-6 shadow-admin-card">
            <h1 className="text-base font-semibold">Không thể xác thực Admin</h1>
            <p className="mt-2 text-sm leading-6 text-admin-secondary-text">
              Kết nối tới máy chủ chưa thành công. Hãy thử lại khi backend sẵn sàng.
            </p>
            <button
              type="button"
              onClick={() => {
                setAdminAccess("checking");
                setAuthRetry((retry) => retry + 1);
              }}
              className="mt-5 inline-flex min-h-10 items-center justify-center rounded-lg bg-admin-dark-accent px-4 text-sm font-medium text-admin-white transition-colors hover:bg-admin-accent-hover hover:text-admin-charcoal focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-admin-dark-accent"
            >
              Thử lại
            </button>
          </section>
        )}
      </div>
    )}
    </>
  );
}
