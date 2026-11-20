"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { MobileNavigation } from "@/components/layout/mobile-navigation";
import { CommandPalette } from "@/components/layout/command-palette";
import { CreateMeetingDialog } from "@/components/shared/create-meeting-dialog";
import { JoinMeetingDialog } from "@/components/shared/join-meeting-dialog";
import { useDashboardLenis } from "@/components/ambient/lenis-provider";

const PaperInkShader = dynamic(
  () =>
    import("@/components/ambient/paper-ink-shader").then(
      (mod) => mod.PaperInkShader
    ),
  { ssr: false }
);

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const [cmdCreateOpen, setCmdCreateOpen] = React.useState(false);
  const [cmdJoinOpen, setCmdJoinOpen] = React.useState(false);
  const scrollContainerRef = React.useRef<HTMLElement | null>(null);

  useDashboardLenis(scrollContainerRef);

  return (
    <div className="flex h-screen w-full overflow-hidden bg-paper bg-paper-grain text-ink relative">
      {/* Warm Editorial Ink-Wash Paper Backdrop */}
      <PaperInkShader />

      {/* Desktop Dock Sidebar */}
      <AppSidebar />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden relative z-10 isolate">
        <AppHeader onToggleMobileMenu={() => setMobileMenuOpen(true)} />

        {/* Scrollable page body */}
        <main
          ref={scrollContainerRef}
          data-dashboard-scroll
          className="flex-1 overflow-y-auto pb-20 md:pb-8 focus:outline-none scroll-smooth"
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
