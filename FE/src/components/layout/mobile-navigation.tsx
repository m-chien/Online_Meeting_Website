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

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 bg-ink/60 md:hidden"
          onClick={onClose}
        >
          <div
            className="fixed inset-y-0 left-0 w-72 bg-room text-paper p-5 flex flex-col justify-between border-r border-room-soft"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-paper/15">
                <div className="flex items-center gap-2.5">
                  <MeetSpaceLogo className="w-8 h-8" />
                  <span className="font-editorial text-lg font-semibold tracking-tight text-paper">
                    MeetSpace
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Đóng menu"
                  className="p-1.5 rounded-sm text-paper/65 hover:text-paper hover:bg-room-soft cursor-pointer"
                >
                  <X className="w-5 h-5" strokeWidth={1.5} />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2 my-4">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    setCreateOpen(true);
                  }}
                  className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-sm bg-accent text-accent-ink border border-ink text-xs font-medium shadow-[2px_2px_0_0_#0D0B09] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" strokeWidth={1.5} />
                  <span>{t.newMeeting}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    setJoinOpen(true);
                  }}
                  className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-sm bg-paper text-ink border border-ink text-xs font-medium shadow-[2px_2px_0_0_#0D0B09] cursor-pointer"
                >
                  <LogIn className="w-3.5 h-3.5" strokeWidth={1.5} />
                  <span>{t.joinRoom}</span>
                </button>
              </div>

              <nav className="flex flex-col gap-1.5 mt-2">
                {navLinks.map((item) => {
                  const isActive =
                    item.href === "/dashboard"
                      ? pathname === "/" || pathname === "/dashboard"
                      : pathname.startsWith(item.href);
                  const Icon = item.icon;

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={onClose}
                      className={cn(
                        "flex items-center gap-3 px-3.5 py-2.5 rounded-sm text-sm font-medium transition-colors",
                        isActive
                          ? "bg-accent text-accent-ink border border-ink shadow-[2px_2px_0_0_#0D0B09]"
                          : "text-paper/65 hover:bg-room-soft hover:text-paper"
                      )}
                    >
                      <Icon className="w-4 h-4" strokeWidth={1.5} />
                      <span>{item.name}</span>
                    </Link>
                  );
                })}
              </nav>
            </div>

            <div className="pt-4 border-t border-paper/15 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Avatar className="w-9 h-9 border border-paper/30">
                  {userProfile.avatar ? (
                    <AvatarImage src={userProfile.avatar} alt={userProfile.name} />
                  ) : null}
                  <AvatarFallback className="bg-room-soft text-paper font-mono text-xs">
                    {getInitials(userProfile.name)}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <div className="text-xs font-semibold text-paper">{userProfile.name}</div>
                  {userProfile.email && (
                    <div className="text-[11px] text-paper/60">{userProfile.email}</div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Bottom Navigation Bar */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-paper border-t border-line px-4 py-2 flex items-center justify-around">
        <Link
          href="/dashboard"
          className={cn(
            "flex flex-col items-center gap-1 text-[10px] font-medium py-1 px-2 rounded-sm transition-colors",
            pathname === "/" || pathname === "/dashboard"
              ? "text-accent font-semibold"
              : "text-ink-soft hover:text-ink"
          )}
        >
          <LayoutDashboard className="w-4 h-4" strokeWidth={1.5} />
          <span>{t.navDashboard}</span>
        </Link>
        <Link
          href="/meetings"
          className={cn(
            "flex flex-col items-center gap-1 text-[10px] font-medium py-1 px-2 rounded-sm transition-colors",
            pathname.startsWith("/meetings")
              ? "text-accent font-semibold"
              : "text-ink-soft hover:text-ink"
          )}
        >
          <Video className="w-4 h-4" strokeWidth={1.5} />
          <span>{t.navMeetings}</span>
        </Link>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          aria-label={t.newMeeting}
          className="flex items-center justify-center -mt-5 w-11 h-11 rounded-sm bg-accent text-accent-ink border border-ink shadow-hard-sm hard-press-sm cursor-pointer"
        >
          <Plus className="w-5 h-5" strokeWidth={1.5} />
        </button>
        <Link
          href="/schedule"
          className={cn(
            "flex flex-col items-center gap-1 text-[10px] font-medium py-1 px-2 rounded-sm transition-colors",
            pathname.startsWith("/schedule")
              ? "text-accent font-semibold"
              : "text-ink-soft hover:text-ink"
          )}
        >
          <Calendar className="w-4 h-4" strokeWidth={1.5} />
          <span>{t.navSchedule}</span>
        </Link>
        <Link
          href="/contacts"
          className={cn(
            "flex flex-col items-center gap-1 text-[10px] font-medium py-1 px-2 rounded-sm transition-colors",
            pathname.startsWith("/contacts")
              ? "text-accent font-semibold"
              : "text-ink-soft hover:text-ink"
          )}
        >
          <Users className="w-4 h-4" strokeWidth={1.5} />
          <span>{t.navContacts}</span>
        </Link>
      </div>

      <CreateMeetingDialog open={createOpen} onOpenChange={setCreateOpen} />
      <JoinMeetingDialog open={joinOpen} onOpenChange={setJoinOpen} />
    </>
  );
}
