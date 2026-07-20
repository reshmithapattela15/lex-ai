import { create } from "zustand";

export type AppView =
  | "landing"
  | "auth"
  | "dashboard";

export type DashboardView =
  | "overview"
  | "upload"
  | "chat"
  | "review"
  | "risk"
  | "compare"
  | "shares"
  | "cases"
  | "dictionary"
  | "notices"
  | "translate"
  | "templates"
  | "summarizer"
  | "calendar"
  | "history"
  | "bookmarks"
  | "versions"
  | "insights"
  | "compliance"
  | "analytics"
  | "notifications"
  | "team"
  | "settings"
  | "billing"
  | "help"
  | "onboarding"
  | "profile";

interface AppState {
  view: AppView;
  dashboardView: DashboardView;
  authMode: "login" | "signup";
  selectedDocumentId: string | null;
  searchOpen: boolean;
  commandOpen: boolean;
  sidebarCollapsed: boolean;
  setView: (view: AppView) => void;
  setDashboardView: (view: DashboardView) => void;
  setAuthMode: (mode: "login" | "signup") => void;
  setSelectedDocumentId: (id: string | null) => void;
  setSearchOpen: (open: boolean) => void;
  setCommandOpen: (open: boolean) => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
}

export const useAppStore = create<AppState>((set) => ({
  view: "landing",
  dashboardView: "overview",
  authMode: "login",
  selectedDocumentId: null,
  searchOpen: false,
  commandOpen: false,
  sidebarCollapsed: false,
  setView: (view) => set({ view }),
  setDashboardView: (dashboardView) => set({ dashboardView }),
  setAuthMode: (authMode) => set({ authMode }),
  setSelectedDocumentId: (selectedDocumentId) =>
    set({ selectedDocumentId }),
  setSearchOpen: (searchOpen) => set({ searchOpen }),
  setCommandOpen: (commandOpen) => set({ commandOpen }),
  setSidebarCollapsed: (sidebarCollapsed) => set({ sidebarCollapsed }),
}));
