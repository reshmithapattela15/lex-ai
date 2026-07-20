"use client";

import { useEffect } from "react";
import { useAppStore } from "@/lib/store";

/**
 * Shown on /sign-in and /sign-up when Clerk keys are not configured.
 *
 * Flips the in-app store into the legacy auth view (matching the requested
 * mode) and replaces the URL so the user lands back on `/` with the auth card
 * visible.
 */
export function LegacyAuthRedirect({ mode }: { mode: "login" | "signup" }) {
  const setView = useAppStore((s) => s.setView);
  const setAuthMode = useAppStore((s) => s.setAuthMode);

  useEffect(() => {
    setAuthMode(mode);
    setView("auth");
    window.history.replaceState({}, "", "/");
  }, [mode, setAuthMode, setView]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="flex flex-col items-center gap-4">
        <div className="h-8 w-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        <p className="text-sm text-muted-foreground">Loading LexAI…</p>
      </div>
    </div>
  );
}
