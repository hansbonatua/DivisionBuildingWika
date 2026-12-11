"use client";

import { useState } from "react";
import DashboardHeader from "@/components/dashboard/DashboardHeader";
import DashboardSidebar from "@/components/dashboard/DashboardSidebar";
import WibexRobotAssistant from "@/components/dashboard/help/WibexRobotAssistant";
import type { TechnicalHelpLinkDto } from "@/lib/technical-help/types";

export default function DashboardShell({
  children,
  user,
  helpLinks,
  canManageHelp = false,
}: {
  children: React.ReactNode;
  user?: { name: string; role: string; mslAccess?: boolean; photoUrl?: string | null };
  // Server-fetched by app/dashboard/layout.tsx. Optional so the shell keeps
  // working for any caller that does not provide the assistant.
  helpLinks?: TechnicalHelpLinkDto[];
  canManageHelp?: boolean;
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="flex min-h-screen w-full max-w-full flex-col overflow-x-clip bg-surface text-primary antialiased">
      <DashboardHeader sidebarOpen={sidebarOpen} onToggleSidebar={() => setSidebarOpen((prev) => !prev)} user={user} />
      <div className="flex min-h-0 flex-1">
        <DashboardSidebar
          open={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          userRole={user?.role}
          mslAccess={user?.mslAccess}
        />
        {sidebarOpen ? (
          <button
            type="button"
            aria-label="Tutup navigasi"
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 z-40 bg-primary/45 md:hidden"
          />
        ) : null}
        <main className="min-w-0 flex-1 overflow-y-auto bg-surface p-6 lg:p-8">
          <div className="mx-auto max-w-[1440px]">{children}</div>
        </main>
      </div>
      {/* Rendered as a SIBLING of <main>: `main` scrolls, so a fixed element
          inside it would be clipped/offset while scrolling. */}
      <WibexRobotAssistant
        initialLinks={helpLinks ?? []}
        canManageHelp={canManageHelp}
      />
    </div>
  );
}
