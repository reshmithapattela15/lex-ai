"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import dynamic from "next/dynamic";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import {
  DashboardSidebar,
  DashboardTopBar,
} from "@/components/dashboard/sidebar";
import { CommandPalette } from "@/components/dashboard/command-palette";
import { useAppStore } from "@/lib/store";

// Lazy load all dashboard views to reduce initial bundle size and memory usage
const OverviewView = dynamic(() => import("@/components/dashboard/views/overview").then(m => ({ default: m.OverviewView })), { ssr: false });
const UploadView = dynamic(() => import("@/components/dashboard/views/upload").then(m => ({ default: m.UploadView })), { ssr: false });
const ChatView = dynamic(() => import("@/components/dashboard/views/chat").then(m => ({ default: m.ChatView })), { ssr: false });
const ReviewView = dynamic(() => import("@/components/dashboard/views/review").then(m => ({ default: m.ReviewView })), { ssr: false });
const RiskView = dynamic(() => import("@/components/dashboard/views/risk").then(m => ({ default: m.RiskView })), { ssr: false });
const CompareView = dynamic(() => import("@/components/dashboard/views/compare").then(m => ({ default: m.CompareView })), { ssr: false });
const SharesView = dynamic(() => import("@/components/dashboard/views/shares").then(m => ({ default: m.SharesView })), { ssr: false });
const CasesView = dynamic(() => import("@/components/dashboard/views/cases").then(m => ({ default: m.CasesView })), { ssr: false });
const DictionaryView = dynamic(() => import("@/components/dashboard/views/dictionary").then(m => ({ default: m.DictionaryView })), { ssr: false });
const NoticesView = dynamic(() => import("@/components/dashboard/views/notices").then(m => ({ default: m.NoticesView })), { ssr: false });
const TranslateView = dynamic(() => import("@/components/dashboard/views/translate").then(m => ({ default: m.TranslateView })), { ssr: false });
const TemplatesView = dynamic(() => import("@/components/dashboard/views/templates").then(m => ({ default: m.TemplatesView })), { ssr: false });
const CalendarView = dynamic(() => import("@/components/dashboard/views/calendar").then(m => ({ default: m.CalendarView })), { ssr: false });
const InsightsView = dynamic(() => import("@/components/dashboard/views/insights").then(m => ({ default: m.InsightsView })), { ssr: false });
const HistoryView = dynamic(() => import("@/components/dashboard/views/history").then(m => ({ default: m.HistoryView })), { ssr: false });
const BookmarksView = dynamic(() => import("@/components/dashboard/views/bookmarks").then(m => ({ default: m.BookmarksView })), { ssr: false });
const NotificationsView = dynamic(() => import("@/components/dashboard/views/notifications").then(m => ({ default: m.NotificationsView })), { ssr: false });
const SettingsView = dynamic(() => import("@/components/dashboard/views/settings").then(m => ({ default: m.SettingsView })), { ssr: false });
const BillingView = dynamic(() => import("@/components/dashboard/views/billing").then(m => ({ default: m.BillingView })), { ssr: false });
const ProfileView = dynamic(() => import("@/components/dashboard/views/profile").then(m => ({ default: m.ProfileView })), { ssr: false });
const TeamView = dynamic(() => import("@/components/dashboard/views/team").then(m => ({ default: m.TeamView })), { ssr: false });
const VersionsView = dynamic(() => import("@/components/dashboard/views/versions").then(m => ({ default: m.VersionsView })), { ssr: false });
const HelpView = dynamic(() => import("@/components/dashboard/views/help").then(m => ({ default: m.HelpView })), { ssr: false });
const ComplianceView = dynamic(() => import("@/components/dashboard/views/compliance").then(m => ({ default: m.ComplianceView })), { ssr: false });
const SummarizerView = dynamic(() => import("@/components/dashboard/views/summarizer").then(m => ({ default: m.SummarizerView })), { ssr: false });
const OnboardingView = dynamic(() => import("@/components/dashboard/views/onboarding").then(m => ({ default: m.OnboardingView })), { ssr: false });
const AnalyticsView = dynamic(() => import("@/components/dashboard/views/analytics").then(m => ({ default: m.AnalyticsView })), { ssr: false });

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
      case "shares":
        return <SharesView />;
      case "cases":
        return <CasesView />;
      case "dictionary":
        return <DictionaryView />;
      case "notices":
        return <NoticesView />;
      case "translate":
        return <TranslateView />;
      case "templates":
        return <TemplatesView />;
      case "summarizer":
        return <SummarizerView />;
      case "calendar":
        return <CalendarView />;
      case "insights":
        return <InsightsView />;
      case "compliance":
        return <ComplianceView />;
      case "analytics":
        return <AnalyticsView />;
      case "history":
        return <HistoryView />;
      case "bookmarks":
        return <BookmarksView />;
      case "versions":
        return <VersionsView />;
      case "notifications":
        return <NotificationsView />;
      case "team":
        return <TeamView />;
      case "settings":
        return <SettingsView />;
      case "billing":
        return <BillingView />;
      case "help":
        return <HelpView />;
      case "onboarding":
        return <OnboardingView />;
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
