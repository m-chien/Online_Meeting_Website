"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  type MotionValue,
} from "motion/react";
import { useAutoAnimate } from "@formkit/auto-animate/react";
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
  ShieldCheck,
  Check,
} from "lucide-react";
import { cn, getInitials } from "@/lib/utils";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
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
import { MeetSpaceLogo } from "@/components/ui/brand-icons";
import { authApi } from "@/lib/api";
import { useLanguage } from "@/lib/i18n";
import { EDITORIAL_SPRING, useMotionBudget } from "@/lib/motion";

export interface NavItem {
  name: string;
  href: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}

interface DockItemProps {
  item: NavItem;
  isActive: boolean;
  mouseY: MotionValue<number>;
  fullMotion: boolean;
}

function SidebarDockItem({ item, isActive, mouseY, fullMotion }: DockItemProps) {
  const Icon = item.icon;
  const itemRef = React.useRef<HTMLDivElement | null>(null);

  const distance = useTransform(mouseY, (val) => {
    const bounds = itemRef.current?.getBoundingClientRect();
    if (!bounds || val === Infinity) return 200;
    return Math.abs(val - (bounds.top + bounds.height / 2));
  });

  const rawScale = useTransform(distance, [0, 72, 130], [1.35, 1.12, 1]);
  const scale = useSpring(rawScale, EDITORIAL_SPRING);

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <motion.div
          ref={itemRef}
          style={fullMotion ? { scale } : undefined}
          className="relative flex items-center justify-center origin-left will-change-transform"
        >
          <Link
            href={item.href}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "editorial-focus relative flex items-center justify-center w-11 h-11 rounded-sm transition-colors duration-150",
              isActive
                ? "text-accent-ink"
                : "text-paper/60 hover:text-paper hover:bg-room-soft border border-transparent"
            )}
          >
            {isActive && (
              <motion.span
                layoutId="sidebar-dock-active"
                transition={EDITORIAL_SPRING}
                aria-hidden="true"
                className="absolute inset-0 rounded-sm bg-accent border border-ink shadow-[2px_2px_0_0_#0D0B09]"
              />
            )}
            <Icon className="relative z-10 w-[19px] h-[19px]" strokeWidth={1.5} />
          </Link>
        </motion.div>
      </TooltipTrigger>
      <TooltipContent
        side="right"
        sideOffset={10}
        className="font-mono uppercase tracking-wider text-[11px] bg-room text-paper border border-paper/20 shadow-hard-room px-2.5 py-1 rounded-sm"
      >
        {item.name}
      </TooltipContent>
    </Tooltip>
  );
}

export function AppSidebar() {
  const pathname = usePathname();
  const budget = useMotionBudget();
  const mouseY = useMotionValue(Infinity);
  const [notifListRef] = useAutoAnimate<HTMLDivElement>({ duration: 220 });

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
  const { t, isVietnamese } = useLanguage();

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

  const navItems: NavItem[] = [
    { name: t.navDashboard, href: "/dashboard", icon: LayoutDashboard },
    { name: t.navMeetings, href: "/meetings", icon: Video },
    { name: t.navSchedule, href: "/schedule", icon: Calendar },
    { name: t.navContacts, href: "/contacts", icon: Users },
    { name: t.navRecordings, href: "/recordings", icon: Film },
    { name: t.navHistory, href: "/history", icon: History },
    { name: t.navSettings, href: "/settings", icon: Settings },
  ];

  const unreadCount = notifications.filter((n) => !n.read).length;

  const markAllAsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  return (
    <TooltipProvider delayDuration={90}>
      <aside className="hidden md:flex flex-col items-center justify-between w-[76px] min-w-[76px] h-screen bg-room border-r border-room-soft py-5 select-none z-30 sticky top-0">
        {/* Brand Logo Top */}
        <div className="flex flex-col items-center gap-7">
          <Link
            href="/dashboard"
            className="editorial-focus group relative flex items-center justify-center rounded-sm transition-transform duration-150 hover:translate-x-[1px] hover:translate-y-[1px]"
            aria-label="MeetSpace Trang chủ"
          >
            <MeetSpaceLogo className="w-10 h-10 shadow-hard-room" />
          </Link>

          {/* Dock Navigation Items */}
          <nav
            aria-label="Điều hướng chính"
            onMouseMove={(e) => {
              if (budget === "full") mouseY.set(e.clientY);
            }}
            onMouseLeave={() => mouseY.set(Infinity)}
            className="flex flex-col items-center gap-2.5 py-1"
          >
            {navItems.map((item) => {
              const isActive =
                item.href === "/dashboard"
                  ? pathname === "/" || pathname === "/dashboard"
                  : pathname.startsWith(item.href);

              return (
                <SidebarDockItem
                  key={item.href}
                  item={item}
                  isActive={isActive}
                  mouseY={mouseY}
                  fullMotion={budget === "full"}
                />
              );
            })}
          </nav>
        </div>

        {/* Bottom Actions */}
        <div className="flex flex-col items-center gap-4">
          {/* Notifications Popover */}
          <Popover>
            <Tooltip>
              <TooltipTrigger asChild>
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    aria-label={isVietnamese ? "Thông báo" : "Notifications"}
                    className="editorial-focus relative flex items-center justify-center w-10 h-10 rounded-sm bg-room-soft/60 border border-paper/10 text-paper/65 hover:text-paper hover:bg-room-soft transition-colors cursor-pointer"
                  >
                    <Bell className="w-[18px] h-[18px]" strokeWidth={1.5} />
                    {unreadCount > 0 && (
                      <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-accent ring-2 ring-room" />
                    )}
                  </button>
                </PopoverTrigger>
              </TooltipTrigger>
              <TooltipContent
                side="right"
                className="font-mono uppercase tracking-wider text-[11px] bg-room text-paper border border-paper/20 shadow-hard-room px-2.5 py-1 rounded-sm"
              >
                {isVietnamese ? `Thông báo (${unreadCount})` : `Notifications (${unreadCount})`}
              </TooltipContent>
            </Tooltip>

            <PopoverContent
              side="right"
              align="end"
              className="w-80 p-0 border border-ink rounded-sm shadow-hard overflow-hidden bg-paper text-ink"
            >
              <div className="p-3.5 border-b border-line flex items-center justify-between bg-paper-deep">
                <div>
                  <h4 className="font-mono text-xs uppercase tracking-wider font-semibold text-ink">
                    {isVietnamese ? "Thông báo" : "Notifications"}
                  </h4>
                  <p className="text-xs text-ink-soft mt-0.5">
                    {isVietnamese ? "Cập nhật chuyến họp mới" : "Station updates & invites"}
                  </p>
                </div>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={markAllAsRead}
                    className="text-xs text-accent font-medium hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" strokeWidth={1.5} />
                    {isVietnamese ? "Đã đọc" : "Mark read"}
                  </button>
                )}
              </div>
              <div ref={notifListRef} className="max-h-72 overflow-y-auto divide-y divide-line">
                {notifications.length === 0 ? (
                  <div className="p-5 text-center text-xs text-ink-soft">
                    {isVietnamese ? "Chưa có thông báo mới." : "No new notifications."}
                  </div>
                ) : (
                  notifications.map((n) => (
                    <div
                      key={n.id}
                      className={cn(
                        "p-3.5 text-xs transition-colors hover:bg-paper-deep/50",
                        !n.read && "bg-accent/5"
                      )}
                    >
                      <div className="flex items-center justify-between font-semibold text-ink">
                        <span>{n.title}</span>
                        <span className="font-mono text-[10px] text-ink-soft">{n.timestamp}</span>
                      </div>
                      <p className="text-ink-soft mt-1 leading-relaxed">{n.description}</p>
                    </div>
                  ))
                )}
              </div>
            </PopoverContent>
          </Popover>

          {/* User Profile Dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label={userProfile.name}
                className="editorial-focus relative group cursor-pointer rounded-full"
              >
                <Avatar className="w-10 h-10 border border-paper/30 group-hover:border-accent transition-colors">
                  {userProfile.avatar ? (
                    <AvatarImage src={userProfile.avatar} alt={userProfile.name} />
                  ) : null}
                  <AvatarFallback className="bg-room-soft text-paper font-mono text-xs font-medium">
                    {getInitials(userProfile.name)}
                  </AvatarFallback>
                </Avatar>
                <span
                  className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-moss border-2 border-room rounded-full"
                  title={isVietnamese ? "Đang trực tuyến" : "Online"}
                />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              side="right"
              align="end"
              className="w-60 p-1.5 border border-ink rounded-sm shadow-hard bg-paper text-ink"
            >
              <DropdownMenuLabel className="font-normal py-2 px-2.5">
                <div className="flex flex-col space-y-1">
                  <p className="text-sm font-semibold text-ink leading-none">{userProfile.name}</p>
                  {userProfile.email && (
                    <p className="text-xs text-ink-soft leading-none">{userProfile.email}</p>
                  )}
                  <div className="pt-1.5 flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-ink-soft">
                    <span className="w-2 h-2 rounded-full bg-moss" />
                    <span>Online · {t.accountRole}</span>
                  </div>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator className="bg-line" />
              <DropdownMenuItem asChild>
                <Link
                  href="/settings"
                  className="flex items-center gap-2.5 cursor-pointer rounded-sm py-2 px-2 text-xs hover:bg-paper-deep"
                >
                  <Settings className="w-4 h-4 text-ink-soft" strokeWidth={1.5} />
                  <span>{isVietnamese ? "Cài đặt tài khoản" : "Account Settings"}</span>
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link
                  href="/settings"
                  className="flex items-center gap-2.5 cursor-pointer rounded-sm py-2 px-2 text-xs hover:bg-paper-deep"
                >
                  <ShieldCheck className="w-4 h-4 text-ink-soft" strokeWidth={1.5} />
                  <span>{isVietnamese ? "Bảo mật & Thiết bị" : "Security & Devices"}</span>
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator className="bg-line" />
              <DropdownMenuItem asChild>
                <Link
                  href="/login"
                  className="flex items-center gap-2.5 cursor-pointer rounded-sm py-2 px-2 text-xs text-danger hover:bg-danger/10"
                >
                  <LogOut className="w-4 h-4" strokeWidth={1.5} />
                  <span>{isVietnamese ? "Đăng xuất" : "Sign out"}</span>
                </Link>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </aside>
    </TooltipProvider>
  );
}
