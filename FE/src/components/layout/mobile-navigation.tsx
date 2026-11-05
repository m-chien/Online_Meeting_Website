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
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { currentUser } from "@/data/mock-data";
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
  const { t } = useLanguage();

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
      {/* Mobile Backdrop & Drawer */}
      {isOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#1B2737]/60 backdrop-blur-xs md:hidden"
          onClick={onClose}
        >
          <div
            className="fixed inset-y-0 left-0 w-72 bg-[#293B52] text-white p-5 shadow-2xl flex flex-col justify-between"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              {/* Header */}
              <div className="flex items-center justify-between pb-4 border-b border-white/10">
                <div className="flex items-center gap-2.5">
                  <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-[#D4A477] text-[#293B52] font-bold text-sm">
                    M
                  </div>
                  <span className="font-bold text-base tracking-wide">MeetSpace</span>
                </div>
                <button
                  onClick={onClose}
                  className="p-1 rounded-md text-white/70 hover:text-white hover:bg-white/10"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Fast Action Buttons */}
              <div className="grid grid-cols-2 gap-2 my-4">
                <button
                  onClick={() => {
                    onClose();
                    setCreateOpen(true);
                  }}
                  className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-white text-[#293B52] text-xs font-semibold shadow-xs"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>New</span>
                </button>
                <button
                  onClick={() => {
                    onClose();
                    setJoinOpen(true);
                  }}
                  className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-white/10 text-white text-xs font-semibold hover:bg-white/15"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Join</span>
                </button>
              </div>

              {/* Navigation links */}
              <nav className="flex flex-col gap-1 mt-2">
                {navLinks.map((item) => {
                  const isActive =
                    item.href === "/dashboard"
                      ? pathname === "/" || pathname === "/dashboard"
                      : pathname.startsWith(item.href);
                  const Icon = item.icon;

                  return (
                    <Link
                      key={item.name}
                      href={item.href}
                      onClick={onClose}
                      className={cn(
                        "flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors",
                        isActive
                          ? "bg-white/15 text-white font-semibold"
                          : "text-white/70 hover:bg-white/10 hover:text-white"
                      )}
                    >
                      <Icon className="w-4 h-4" />
                      <span>{item.name}</span>
                    </Link>
                  );
                })}
              </nav>
            </div>

            {/* User Profile */}
            <div className="pt-4 border-t border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Avatar className="w-9 h-9 border border-white/20">
                  <AvatarImage src={currentUser.avatar} />
                  <AvatarFallback>AM</AvatarFallback>
                </Avatar>
                <div>
                  <div className="text-xs font-semibold">{currentUser.name}</div>
                  <div className="text-[11px] text-white/60">{currentUser.email}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Bottom Navigation Bar (Persistent for quick thumb access) */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#E5E9EE] px-4 py-2 flex items-center justify-around">
        <Link
          href="/dashboard"
          className={cn(
            "flex flex-col items-center gap-1 text-[10px] font-medium py-1 px-2 rounded-lg transition-colors",
            pathname === "/" || pathname === "/dashboard"
              ? "text-[#293B52] font-bold"
              : "text-[#7B8795] hover:text-[#263345]"
          )}
        >
          <LayoutDashboard className="w-4 h-4" />
          <span>{t.navDashboard}</span>
        </Link>
        <Link
          href="/meetings"
          className={cn(
            "flex flex-col items-center gap-1 text-[10px] font-medium py-1 px-2 rounded-lg transition-colors",
            pathname.startsWith("/meetings")
              ? "text-[#293B52] font-bold"
              : "text-[#7B8795] hover:text-[#263345]"
          )}
        >
          <Video className="w-4 h-4" />
          <span>{t.navMeetings}</span>
        </Link>
        <button
          onClick={() => setCreateOpen(true)}
          className="flex items-center justify-center -mt-5 w-11 h-11 rounded-full bg-[#293B52] text-white shadow-lg shadow-[#293B52]/30 active:scale-95 transition-transform"
        >
          <Plus className="w-5 h-5" />
        </button>
        <Link
          href="/schedule"
          className={cn(
            "flex flex-col items-center gap-1 text-[10px] font-medium py-1 px-2 rounded-lg transition-colors",
            pathname.startsWith("/schedule")
              ? "text-[#293B52] font-bold"
              : "text-[#7B8795] hover:text-[#263345]"
          )}
        >
          <Calendar className="w-4 h-4" />
          <span>{t.navSchedule}</span>
        </Link>
        <Link
          href="/contacts"
          className={cn(
            "flex flex-col items-center gap-1 text-[10px] font-medium py-1 px-2 rounded-lg transition-colors",
            pathname.startsWith("/contacts")
              ? "text-[#293B52] font-bold"
              : "text-[#7B8795] hover:text-[#263345]"
          )}
        >
          <Users className="w-4 h-4" />
          <span>{t.navContacts}</span>
        </Link>
      </div>

      <CreateMeetingDialog open={createOpen} onOpenChange={setCreateOpen} />
      <JoinMeetingDialog open={joinOpen} onOpenChange={setJoinOpen} />
    </>
  );
}

