"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "motion/react";
import {
  LayoutDashboard,
  Video,
  Calendar,
  Users,
  Film,
  History,
  Settings,
  Bell,
  LogOut,
  Check,
  ChevronsUpDown,
} from "lucide-react";
import { cn, getInitials } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { MeetSpaceLogo, VoiceWaveBars } from "@/components/ui/brand-icons";
import { authApi } from "@/lib/api";
import { useLanguage } from "@/lib/i18n";

export interface NavItem {
  name: string;
  href: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}

export function AppSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { t, isVietnamese } = useLanguage();

  const [notifications, setNotifications] = React.useState<
    { id: string; title: string; description: string; timestamp: string; read: boolean }[]
  >([]);
  const [userProfile, setUserProfile] = React.useState<{
    name: string;
    email: string;
    avatar?: string;
  }>({
    name: "Thành viên",
    email: "",
  });

  React.useEffect(() => {
    authApi
      .getMe()
      .then((u) => {
        if (u) {
          setUserProfile({
            name: u.fullName || "Thành viên",
            email: u.email || "",
            avatar: u.avatarUrl,
          });
        }
      })
      .catch(() => {});
  }, []);

  const primaryNav: NavItem[] = [
    { name: t.navDashboard, href: "/dashboard", icon: LayoutDashboard },
    { name: t.navMeetings, href: "/meetings", icon: Video },
    { name: t.navSchedule, href: "/schedule", icon: Calendar },
    { name: t.navContacts, href: "/contacts", icon: Users },
    { name: t.navRecordings, href: "/recordings", icon: Film },
    { name: t.navHistory, href: "/history", icon: History },
  ];

  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleMarkAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const handleLogout = async () => {
    await authApi.logout();
    router.push("/login");
  };

  return (
    <aside className="hidden md:flex flex-col w-64 bg-paper text-ink border-r border-line h-screen shrink-0 select-none">
      {/* Brand Lockup */}
      <div className="h-16 px-4 flex items-center justify-between border-b border-line">
        <Link
          href="/dashboard"
          className="flex items-center gap-2.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent rounded-xl"
        >
          <MeetSpaceLogo className="w-8 h-8" />
          <div>
            <span className="text-[15px] font-bold tracking-tight text-ink block leading-none">
              MeetSpace
            </span>
            <span className="text-[10px] font-mono font-semibold text-accent block mt-0.5 tracking-wider uppercase">
              Meeting Studio
            </span>
          </div>
        </Link>

        {/* Notifications Popover */}
        <Popover>
          <PopoverTrigger asChild>
            <button
              type="button"
              aria-label={isVietnamese ? "Thông báo" : "Notifications"}
              className="relative p-2 rounded-xl text-ink-soft hover:text-ink hover:bg-paper-deep transition-colors cursor-pointer"
            >
              <Bell className="w-4 h-4" strokeWidth={1.85} />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-coral tally-live" />
              )}
            </button>
          </PopoverTrigger>
          <PopoverContent
            side="right"
            align="start"
            sideOffset={12}
            className="w-80 p-0 bg-paper border border-line rounded-2xl shadow-xl overflow-hidden text-ink"
          >
            <div className="px-4 py-3 border-b border-line flex items-center justify-between">
              <span className="text-xs font-semibold text-ink">
                {isVietnamese ? "Thông báo" : "Notifications"}
              </span>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={handleMarkAllRead}
                  className="text-xs text-accent hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <Check className="w-3 h-3" strokeWidth={2} />
                  {isVietnamese ? "Đã đọc hết" : "Mark all read"}
                </button>
              )}
            </div>
            <div className="max-h-72 overflow-y-auto divide-y divide-line">
              {notifications.length === 0 ? (
                <div className="p-6 text-center text-xs text-ink-soft">
                  {isVietnamese ? "Không có thông báo mới." : "You're all caught up."}
                </div>
              ) : (
                notifications.map((n) => (
                  <div key={n.id} className="px-4 py-3 text-xs hover:bg-paper-deep/60">
                    <p className="font-medium text-ink">{n.title}</p>
                    <p className="text-ink-soft mt-0.5">{n.description}</p>
                  </div>
                ))
              )}
            </div>
          </PopoverContent>
        </Popover>
      </div>

      {/* Main Navigation with Soft Pastel Spring Pill */}
      <nav aria-label="Điều hướng chính" className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {primaryNav.map((item) => {
          const Icon = item.icon;
          const isActive =
            pathname === item.href ||
            (item.href !== "/dashboard" && pathname.startsWith(`${item.href}/`));

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "relative group flex items-center gap-3 px-3 py-2 rounded-xl text-[13.5px] transition-colors",
                isActive
                  ? "text-accent font-semibold"
                  : "text-ink-soft hover:text-ink hover:bg-paper-deep/65 font-medium"
              )}
            >
              {isActive && (
                <motion.span
                  layoutId="hifi-sidebar-active"
                  transition={{ type: "spring", stiffness: 320, damping: 30 }}
                  className="absolute inset-0 rounded-xl bg-accent-soft border border-accent/20"
                  aria-hidden="true"
                />
              )}
              <span
                className={cn(
                  "relative z-10 w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-colors",
                  isActive ? "bg-accent text-accent-ink" : "text-ink-soft group-hover:text-ink"
                )}
              >
                <Icon
                  className="w-4 h-4"
                  strokeWidth={isActive ? 2 : 1.75}
                />
              </span>
              <span className="relative z-10 truncate">{item.name}</span>
            </Link>
          );
        })}

        <div className="pt-4 mt-4 border-t border-line">
          <Link
            href="/settings"
            aria-current={pathname === "/settings" ? "page" : undefined}
            className={cn(
              "relative group flex items-center gap-3 px-3 py-2 rounded-xl text-[13.5px] transition-colors",
              pathname === "/settings"
                ? "text-accent font-semibold"
                : "text-ink-soft hover:text-ink hover:bg-paper-deep/65 font-medium"
            )}
          >
            {pathname === "/settings" && (
              <motion.span
                layoutId="hifi-sidebar-active"
                transition={{ type: "spring", stiffness: 320, damping: 30 }}
                className="absolute inset-0 rounded-xl bg-accent-soft border border-accent/20"
                aria-hidden="true"
              />
            )}
            <span
              className={cn(
                "relative z-10 w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-colors",
                pathname === "/settings"
                  ? "bg-accent text-accent-ink"
                  : "text-ink-soft group-hover:text-ink"
              )}
            >
              <Settings className="w-4 h-4" strokeWidth={1.85} />
            </span>
            <span className="relative z-10 truncate">{t.navSettings}</span>
          </Link>
        </div>
      </nav>

      {/* WebRTC Ready Status Pill */}
      <div className="px-3 pb-3">
        <div className="rounded-xl bg-paper-deep/75 border border-line px-3.5 py-2.5 flex items-center justify-between">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-2 h-2 rounded-full bg-moss tally-ready shrink-0" />
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-ink truncate">
                {isVietnamese ? "Kết nối phòng HD" : "HD Room Ready"}
              </p>
              <p className="font-mono text-[10px] text-ink-soft truncate">WebRTC · DTLS</p>
            </div>
          </div>
          <VoiceWaveBars className="h-3.5" barClassName="bg-moss" />
        </div>
      </div>

      {/* Bottom User Menu */}
      <div className="p-3 border-t border-line">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="w-full flex items-center gap-2.5 p-2 rounded-xl hover:bg-paper-deep/70 transition-colors text-left cursor-pointer"
            >
              <Avatar className="w-8 h-8 border border-line shrink-0">
                {userProfile.avatar ? (
                  <AvatarImage src={userProfile.avatar} alt={userProfile.name} />
                ) : null}
                <AvatarFallback className="bg-accent-soft text-accent text-xs font-bold">
                  {getInitials(userProfile.name)}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-ink truncate">{userProfile.name}</p>
                <p className="text-[11px] text-ink-soft truncate">
                  {userProfile.email || (isVietnamese ? "Tài khoản cá nhân" : "Personal account")}
                </p>
              </div>
              <ChevronsUpDown className="w-3.5 h-3.5 text-ink-soft shrink-0" strokeWidth={1.75} />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            side="top"
            align="start"
            sideOffset={8}
            className="w-56 bg-paper border border-line rounded-2xl shadow-xl p-1.5 text-ink"
          >
            <DropdownMenuLabel className="px-2.5 py-2">
              <p className="text-xs font-semibold text-ink truncate">{userProfile.name}</p>
              {userProfile.email && (
                <p className="text-[11px] font-normal text-ink-soft truncate">{userProfile.email}</p>
              )}
            </DropdownMenuLabel>
            <DropdownMenuSeparator className="bg-line" />
            <DropdownMenuItem asChild className="rounded-xl text-xs cursor-pointer">
              <Link href="/settings" className="flex items-center gap-2 py-2 px-2.5">
                <Settings className="w-3.5 h-3.5 text-ink-soft" strokeWidth={1.75} />
                <span>{t.navSettings}</span>
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={handleLogout}
              className="rounded-xl text-xs text-danger focus:text-danger cursor-pointer flex items-center gap-2 py-2 px-2.5"
            >
              <LogOut className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>{isVietnamese ? "Đăng xuất" : "Sign out"}</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </aside>
  );
}
