"use client";

import { useEffect, useState } from "react";
import { useAppStore } from "@/lib/store";
import { LandingPage } from "@/components/landing/landing-page";
import { AuthView } from "@/components/auth/auth-view";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { motion, AnimatePresence } from "framer-motion";

export function AppShell() {
  const { view } = useAppStore();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check if user is already logged in.
    // /api/auth/me resolves the session for both Clerk (when configured) and
    // the legacy cookie-based auth, so no Clerk-specific client logic is
    // needed here.
    fetch("/api/auth/me")
      .then((res) => res.json())
      .then((data) => {
        if (data.user) {
          useAppStore.getState().setView("dashboard");
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
            className="h-10 w-10 border-3 border-primary border-t-transparent rounded-full"
          />
          <p className="text-sm text-muted-foreground">Loading LexAI...</p>
        </div>
      </div>
    );
  }

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={view}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
      >
        {view === "landing" && <LandingPage />}
        {view === "auth" && <AuthView />}
        {view === "dashboard" && <DashboardShell />}
      </motion.div>
    </AnimatePresence>
  );
}
