"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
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
  Sparkles,
  ShieldCheck,
  Check,
} from "lucide-react";
import { cn } from "@/lib/utils";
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
import { currentUser, mockNotifications } from "@/data/mock-data";
import { useLanguage } from "@/lib/i18n";

export interface NavItem {
  name: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
}

export function AppSidebar() {
  const pathname = usePathname();
  const [notifications, setNotifications] = React.useState(mockNotifications);
  const { t } = useLanguage();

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
    <TooltipProvider delayDuration={150}>
      <aside className="hidden md:flex flex-col items-center justify-between w-[72px] min-w-[72px] h-screen bg-[#293B52] border-r border-[#1B2737] py-5 select-none z-30 sticky top-0">
        {/* Brand Logo Top */}
        <div className="flex flex-col items-center gap-6">
          <Link
            href="/dashboard"
            className="group relative flex items-center justify-center w-11 h-11 rounded-xl bg-white/10 hover:bg-white/15 transition-all duration-200 shadow-inner"
          >
            {/* Elegant MeetSpace Geometric Brand Mark */}
            <div className="relative flex items-center justify-center w-7 h-7">
              <span className="absolute inset-0 rounded-lg bg-white/20 transform rotate-6 group-hover:rotate-12 transition-transform duration-300" />
              <span className="absolute inset-0 rounded-lg bg-[#D4A477]/80 transform -rotate-3 group-hover:-rotate-6 transition-transform duration-300" />
              <div className="relative flex items-center justify-center w-5 h-5 rounded-md bg-[#293B52] text-white font-bold text-xs">
                M
              </div>
            </div>
          </Link>

          {/* Navigation Items */}
          <nav className="flex flex-col items-center gap-2">
            {navItems.map((item) => {
              const isActive =
                item.href === "/dashboard"
                  ? pathname === "/" || pathname === "/dashboard"
                  : pathname.startsWith(item.href);
              const Icon = item.icon;

              return (
                <Tooltip key={item.name}>
                  <TooltipTrigger asChild>
                    <Link
                      href={item.href}
                      className={cn(
                        "relative flex items-center justify-center w-11 h-11 rounded-xl text-white/70 hover:text-white transition-all duration-150 group",
                        isActive
                          ? "bg-white/15 text-white shadow-xs font-semibold"
                          : "hover:bg-white/10"
                      )}
                    >
                      {/* Active indicator bar */}
                      {isActive && (
                        <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 bg-[#D4A477] rounded-r-full" />
                      )}
                      <Icon className={cn("w-5 h-5 transition-transform group-hover:scale-105", isActive && "text-white")} />
                    </Link>
                  </TooltipTrigger>
                  <TooltipContent side="right" className="font-medium bg-[#1B2737] text-white border border-white/10">
                    {item.name}
                  </TooltipContent>
                </Tooltip>
              );
            })}
          </nav>
        </div>

        {/* Bottom Actions: Notifications Popover & User Avatar Dropdown */}
        <div className="flex flex-col items-center gap-4">
          {/* Notifications Popover */}
          <Popover>
            <Tooltip>
              <TooltipTrigger asChild>
                <PopoverTrigger asChild>
                  <button className="relative flex items-center justify-center w-10 h-10 rounded-xl text-white/75 hover:text-white hover:bg-white/10 transition-colors">
                    <Bell className="w-5 h-5" />
                    {unreadCount > 0 && (
                      <span className="absolute top-2 right-2 flex h-2 w-2">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#D77F7F] opacity-75" />
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-[#D77F7F]" />
                      </span>
                    )}
                  </button>
                </PopoverTrigger>
              </TooltipTrigger>
              <TooltipContent side="right" className="bg-[#1B2737] text-white">
                Notifications ({unreadCount})
              </TooltipContent>
            </Tooltip>

            <PopoverContent side="right" align="end" className="w-80 p-0 shadow-2xl border-[#E5E9EE]">
              <div className="p-3.5 border-b border-[#E5E9EE] flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-semibold text-[#263345]">Notifications</h4>
                  <p className="text-xs text-[#7B8795]">Stay updated on invites and recordings</p>
                </div>
                {unreadCount > 0 && (
                  <button
                    onClick={markAllAsRead}
                    className="text-xs text-[#293B52] font-medium hover:underline flex items-center gap-1"
                  >
                    <Check className="w-3.5 h-3.5" />
                    Mark read
                  </button>
                )}
              </div>
              <div className="max-h-72 overflow-y-auto divide-y divide-[#E5E9EE]">
                {notifications.map((n) => (
                  <div
                    key={n.id}
                    className={cn(
                      "p-3 text-xs transition-colors hover:bg-[#F5F6F4]",
                      !n.read && "bg-[#E8EEF5]/40"
                    )}
                  >
                    <div className="flex items-center justify-between font-semibold text-[#263345]">
                      <span>{n.title}</span>
                      <span className="text-[10px] text-[#7B8795] font-normal">{n.timestamp}</span>
                    </div>
                    <p className="text-[#7B8795] mt-1 leading-relaxed">{n.description}</p>
                  </div>
                ))}
              </div>
            </PopoverContent>
          </Popover>

          {/* User Profile Dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="relative group focus:outline-none">
                <Avatar className="w-10 h-10 border-2 border-white/20 group-hover:border-[#D4A477] transition-all cursor-pointer">
                  <AvatarImage src={currentUser.avatar} alt={currentUser.name} />
                  <AvatarFallback className="bg-[#364B66] text-white text-xs">
                    AM
                  </AvatarFallback>
                </Avatar>
                {/* Online indicator */}
                <span className="absolute bottom-0 right-0 w-3 h-3 bg-[#739B85] border-2 border-[#293B52] rounded-full" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent side="right" align="end" className="w-56 p-1.5 shadow-xl">
              <DropdownMenuLabel className="font-normal py-2">
                <div className="flex flex-col space-y-1">
                  <p className="text-sm font-semibold text-[#263345] leading-none">{currentUser.name}</p>
                  <p className="text-xs text-[#7B8795] leading-none">{currentUser.email}</p>
                  <div className="pt-1 flex items-center gap-1.5 text-[11px] text-[#739B85] font-medium">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#739B85]" />
                    Online • Product Team
                  </div>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link href="/settings" className="flex items-center gap-2 cursor-pointer">
                  <Settings className="w-4 h-4 text-[#7B8795]" />
                  <span>Account Settings</span>
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href="/settings" className="flex items-center gap-2 cursor-pointer">
                  <ShieldCheck className="w-4 h-4 text-[#739B85]" />
                  <span>Security & Devices</span>
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href="/dashboard" className="flex items-center gap-2 cursor-pointer">
                  <Sparkles className="w-4 h-4 text-[#D4A477]" />
                  <span>MeetSpace Enterprise</span>
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link href="/login" className="flex items-center gap-2 text-[#D77F7F] cursor-pointer focus:text-[#D77F7F]">
                  <LogOut className="w-4 h-4" />
                  <span>Log out</span>
                </Link>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </aside>
    </TooltipProvider>
  );
}

