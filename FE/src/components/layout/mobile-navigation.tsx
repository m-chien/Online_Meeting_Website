"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Video,
  Calendar,
  Users,
  Settings,
  X,
  Plus,
  LogIn,
  Film,
  History,
} from "lucide-react";
import { cn, getInitials } from "@/lib/utils";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { MeetSpaceLogo } from "@/components/ui/brand-icons";
import { Button } from "@/components/ui/button";
import { authApi } from "@/lib/api";
import { CreateMeetingDialog } from "@/components/shared/create-meeting-dialog";
import { JoinMeetingDialog } from "@/components/shared/join-meeting-dialog";
import { useLanguage } from "@/lib/i18n";

interface MobileNavigationProps {
  isOpen: boolean;
  onClose: () => void;
}

export function MobileNavigation({ isOpen, onClose }: MobileNavigationProps) {
  const pathname = usePathname();
  const [createOpen, setCreateOpen] = React.useState(false);
  const [joinOpen, setJoinOpen] = React.useState(false);
  const [userProfile, setUserProfile] = React.useState<{
    name: string;
    email: string;
    avatar?: string;
  }>({
    name: "Thành viên",
    email: "",
  });
  const { t } = useLanguage();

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

  const navLinks = [
    { name: t.navDashboard, href: "/dashboard", icon: LayoutDashboard },
    { name: t.navMeetings, href: "/meetings", icon: Video },
    { name: t.navSchedule, href: "/schedule", icon: Calendar },
    { name: t.navContacts, href: "/contacts", icon: Users },
    { name: t.navRecordings, href: "/recordings", icon: Film },
    { name: t.navHistory, href: "/history", icon: History },
    { name: t.navSettings, href: "/settings", icon: Settings },
  ];

  const bottomTabs = navLinks.slice(0, 4);

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#1B1715]/45 backdrop-blur-[2px] md:hidden"
          onClick={onClose}
        >
          <div
            className="fixed inset-y-0 left-0 w-72 bg-paper text-ink p-4 flex flex-col justify-between border-r border-line shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-line">
                <div className="flex items-center gap-2.5">
                  <MeetSpaceLogo className="w-8 h-8" />
                  <div>
                    <span className="text-sm font-bold tracking-tight text-ink block leading-none">
                      MeetSpace
                    </span>
                    <span className="text-[10px] font-mono font-semibold text-accent uppercase tracking-wider block mt-0.5">
                      Meeting Studio
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Đóng menu"
                  className="p-1.5 rounded-xl text-ink-soft hover:text-ink hover:bg-paper-deep cursor-pointer"
                >
                  <X className="w-5 h-5" strokeWidth={1.75} />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2 my-4">
                <Button
                  size="sm"
                  onClick={() => {
                    onClose();
                    setCreateOpen(true);
                  }}
                  className="gap-1.5 text-xs"
                >
                  <Plus className="w-3.5 h-3.5" strokeWidth={2} />
                  <span>{t.newMeeting}</span>
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    onClose();
                    setJoinOpen(true);
                  }}
                  className="gap-1.5 text-xs"
                >
                  <LogIn className="w-3.5 h-3.5 text-accent" strokeWidth={1.75} />
                  <span>{t.joinRoom}</span>
                </Button>
              </div>

              <nav className="space-y-1">
                {navLinks.map((item) => {
                  const Icon = item.icon;
                  const isActive =
                    pathname === item.href ||
                    (item.href !== "/dashboard" && pathname.startsWith(`${item.href}/`));
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={onClose}
                      className={cn(
                        "flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all",
                        isActive
                          ? "bg-accent-soft text-accent font-semibold border border-accent/20"
                          : "text-ink-soft hover:text-ink hover:bg-paper-deep font-medium"
                      )}
                    >
                      <Icon className={cn("w-4 h-4 shrink-0", isActive ? "text-accent" : "text-ink-soft")} strokeWidth={1.85} />
                      <span>{item.name}</span>
                    </Link>
                  );
                })}
              </nav>
            </div>

            <div className="pt-3 border-t border-line flex items-center gap-2.5">
              <Avatar className="w-8 h-8 border border-line">
                {userProfile.avatar ? (
                  <AvatarImage src={userProfile.avatar} alt={userProfile.name} />
                ) : null}
                <AvatarFallback className="bg-accent-soft text-accent text-xs font-bold">
                  {getInitials(userProfile.name)}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-ink truncate">{userProfile.name}</p>
                {userProfile.email && (
                  <p className="text-[11px] text-ink-soft truncate">{userProfile.email}</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="Điều hướng nhanh"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 h-16 bg-paper/95 backdrop-blur-md border-t border-line grid grid-cols-4 px-2 shadow-[0_-4px_16px_rgba(53,43,39,0.06)]"
      >
        {bottomTabs.map((item) => {
          const Icon = item.icon;
          const isActive =
            pathname === item.href ||
            (item.href !== "/dashboard" && pathname.startsWith(`${item.href}/`));
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors",
                isActive ? "text-accent" : "text-ink-soft"
              )}
            >
              <span
                className={cn(
                  "px-3 py-1 rounded-full transition-colors",
                  isActive ? "bg-accent-soft text-accent" : ""
                )}
              >
                <Icon className="w-4 h-4" strokeWidth={isActive ? 2.2 : 1.75} />
              </span>
              <span className="truncate max-w-[72px]">{item.name}</span>
            </Link>
          );
        })}
      </nav>

      <CreateMeetingDialog open={createOpen} onOpenChange={setCreateOpen} />
      <JoinMeetingDialog open={joinOpen} onOpenChange={setJoinOpen} />
    </>
  );
}
