"use client";

import * as React from "react";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { MobileNavigation } from "@/components/layout/mobile-navigation";
import { CommandPalette } from "@/components/layout/command-palette";
import { CreateMeetingDialog } from "@/components/shared/create-meeting-dialog";
import { JoinMeetingDialog } from "@/components/shared/join-meeting-dialog";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const [cmdCreateOpen, setCmdCreateOpen] = React.useState(false);
  const [cmdJoinOpen, setCmdJoinOpen] = React.useState(false);

  return (
    <div className="flex h-screen w-full overflow-hidden studio-canvas text-ink">
      {/* Desktop Left Broadcast Studio Sidebar */}
      <AppSidebar />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        <AppHeader onToggleMobileMenu={() => setMobileMenuOpen(true)} />

        {/* Scrollable page body */}
        <main
          data-dashboard-scroll
          className="flex-1 overflow-y-auto pb-20 md:pb-10 focus:outline-none"
        >
          <div className="min-h-full">{children}</div>
        </main>
      </div>

      {/* Mobile Drawer & Bottom Navigation */}
      <MobileNavigation
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
      />

      {/* Global Command Palette (Cmd+K / "/") */}
      <CommandPalette
        onOpenCreate={() => setCmdCreateOpen(true)}
        onOpenJoin={() => setCmdJoinOpen(true)}
      />

      <CreateMeetingDialog open={cmdCreateOpen} onOpenChange={setCmdCreateOpen} />
      <JoinMeetingDialog open={cmdJoinOpen} onOpenChange={setCmdJoinOpen} />
    </div>
  );
}
