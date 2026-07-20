"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import {
  DashboardSidebar,
  DashboardTopBar,
} from "@/components/dashboard/sidebar";
import { CommandPalette } from "@/components/dashboard/command-palette";
import { OverviewView } from "@/components/dashboard/views/overview";
import { UploadView } from "@/components/dashboard/views/upload";
import { ChatView } from "@/components/dashboard/views/chat";
import { ReviewView } from "@/components/dashboard/views/review";
import { RiskView } from "@/components/dashboard/views/risk";
import { CompareView } from "@/components/dashboard/views/compare";
import { CasesView } from "@/components/dashboard/views/cases";
import { DictionaryView } from "@/components/dashboard/views/dictionary";
import { NoticesView } from "@/components/dashboard/views/notices";
import { TranslateView } from "@/components/dashboard/views/translate";
import { InsightsView } from "@/components/dashboard/views/insights";
import { HistoryView } from "@/components/dashboard/views/history";
import { SettingsView } from "@/components/dashboard/views/settings";
import { ProfileView } from "@/components/dashboard/views/profile";
import { useAppStore } from "@/lib/store";

export function DashboardShell() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { dashboardView } = useAppStore();

  const renderView = () => {
    switch (dashboardView) {
      case "overview":
        return <OverviewView />;
      case "upload":
        return <UploadView />;
      case "chat":
        return <ChatView />;
      case "review":
        return <ReviewView />;
      case "risk":
        return <RiskView />;
      case "compare":
        return <CompareView />;
      case "cases":
        return <CasesView />;
      case "dictionary":
        return <DictionaryView />;
      case "notices":
        return <NoticesView />;
      case "translate":
        return <TranslateView />;
      case "insights":
        return <InsightsView />;
      case "history":
        return <HistoryView />;
      case "settings":
        return <SettingsView />;
      case "profile":
        return <ProfileView />;
      default:
        return <OverviewView />;
    }
  };

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Desktop sidebar */}
      <div className="hidden lg:block">
        <DashboardSidebar
          collapsed={collapsed}
          onToggle={() => setCollapsed(!collapsed)}
          onNavigate={() => {}}
        />
      </div>

      {/* Mobile sidebar */}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="p-0 w-64">
          <DashboardSidebar
            collapsed={false}
            onToggle={() => setMobileOpen(false)}
            onNavigate={() => setMobileOpen(false)}
          />
        </SheetContent>
      </Sheet>

      {/* Main content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <DashboardTopBar onMenuClick={() => setMobileOpen(true)} />
        <main className="flex-1 overflow-y-auto scrollbar-thin">
          <AnimatePresence mode="wait">
            <motion.div
              key={dashboardView}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className="p-4 lg:p-6"
            >
              {renderView()}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      <CommandPalette />
    </div>
  );
}
