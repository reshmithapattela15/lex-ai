"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useTheme } from "next-themes";
import { useMounted } from "@/hooks/use-mounted";
import {
  Scale,
  LayoutDashboard,
  Upload,
  MessageSquare,
  FileText,
  ShieldAlert,
  GitCompare,
  Share2,
  Search,
  FileSignature,
  History,
  Bookmark,
  Settings,
  User,
  Bell,
  Menu,
  X,
  ChevronLeft,
  ChevronRight,
  LogOut,
  Command,
  TrendingUp,
  Moon,
  Sun,
  Crown,
  Sparkles,
  Languages,
  BookOpen,
  CalendarDays,
  Users,
  CreditCard,
  FileStack,
  GitBranch,
  HelpCircle,
  ShieldCheck,
  FileSearch,
  Rocket,
  BarChart3,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useAppStore, type DashboardView } from "@/lib/store";
import { isClerkEnabled } from "@/lib/clerk-config";
import { toast } from "sonner";

interface NavItem {
  id: DashboardView;
  label: string;
  icon: typeof Scale;
  badge?: string;
}

const navSections: { title: string; items: NavItem[] }[] = [
  {
    title: "Main",
    items: [
      { id: "overview", label: "Dashboard", icon: LayoutDashboard },
      { id: "upload", label: "Upload Documents", icon: Upload },
      { id: "chat", label: "AI Chat", icon: MessageSquare },
      { id: "review", label: "Contract Review", icon: FileText },
      { id: "risk", label: "Risk Detection", icon: ShieldAlert },
      { id: "compare", label: "Compare Contracts", icon: GitCompare },
      { id: "shares", label: "Document Sharing", icon: Share2 },
      { id: "versions", label: "Doc Versions", icon: GitBranch },
    ],
  },
  {
    title: "Legal Tools",
    items: [
      { id: "cases", label: "Case Law Search", icon: Search },
      { id: "dictionary", label: "Legal Dictionary", icon: BookOpen },
      { id: "notices", label: "Legal Notices", icon: FileSignature },
      { id: "translate", label: "Translation", icon: Languages },
      { id: "templates", label: "Templates", icon: FileStack },
      { id: "summarizer", label: "AI Summarizer", icon: FileSearch },
      { id: "compliance", label: "Compliance Check", icon: ShieldCheck },
      { id: "calendar", label: "Calendar", icon: CalendarDays },
      { id: "insights", label: "AI Insights", icon: TrendingUp },
      { id: "analytics", label: "Analytics", icon: BarChart3 },
      { id: "history", label: "History", icon: History },
      { id: "bookmarks", label: "Bookmarks", icon: Bookmark },
    ],
  },
  {
    title: "Account",
    items: [
      { id: "onboarding", label: "Getting Started", icon: Rocket },
      { id: "team", label: "Team Workspace", icon: Users },
      { id: "notifications", label: "Notifications", icon: Bell },
      { id: "settings", label: "Settings", icon: Settings },
      { id: "billing", label: "Billing", icon: CreditCard },
      { id: "help", label: "Help Center", icon: HelpCircle },
      { id: "profile", label: "Profile", icon: User },
    ],
  },
];

interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
  onNavigate: () => void;
}

export function DashboardSidebar({ collapsed, onToggle, onNavigate }: SidebarProps) {
  const { dashboardView, setDashboardView } = useAppStore();
  const [unreadNotifs, setUnreadNotifs] = useState(0);
  const [hoveredItem, setHoveredItem] = useState<string | null>(null);

  useEffect(() => {
    const loadUnread = async () => {
      try {
        const res = await fetch("/api/notifications?read=false");
        const data = await res.json();
        setUnreadNotifs((data.notifications || []).length);
      } catch {
        // ignore
      }
    };
    loadUnread();
    const interval = setInterval(loadUnread, 30000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div
      className={`flex h-full flex-col border-r border-border/40 bg-sidebar transition-all duration-300 ${
        collapsed ? "w-[72px]" : "w-64"
      }`}
    >
      {/* Logo */}
      <div className="flex h-16 items-center justify-between px-4 border-b border-border/40 shrink-0">
        <div className="flex items-center gap-2 overflow-hidden">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl gradient-bg shadow-lg shrink-0 animate-pulse-glow">
            <Scale className="h-5 w-5 text-white" />
          </div>
          {!collapsed && (
            <motion.span
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              className="text-lg font-bold tracking-tight whitespace-nowrap"
            >
              Lex<span className="gradient-text">AI</span>
            </motion.span>
          )}
        </div>
        {!collapsed && (
          <Button
            variant="ghost"
            size="icon"
            onClick={onToggle}
            className="h-7 w-7 rounded-lg hidden lg:flex"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto scrollbar-thin px-3 py-4 space-y-6">
        {navSections.map((section) => (
          <div key={section.title} className="space-y-1">
            {!collapsed && (
              <h3 className="px-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                {section.title}
              </h3>
            )}
            {section.items.map((item) => {
              const isActive = dashboardView === item.id;
              const isNotifBadge = item.id === "notifications" && unreadNotifs > 0;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setDashboardView(item.id);
                    onNavigate();
                  }}
                  onMouseEnter={() => setHoveredItem(item.id)}
                  onMouseLeave={() => setHoveredItem(null)}
                  className={`group relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200 ${
                    isActive
                      ? "gradient-bg text-white shadow-md shadow-primary/20"
                      : "text-muted-foreground hover:text-foreground"
                  } ${collapsed ? "justify-center" : ""}`}
                  title={collapsed ? item.label : undefined}
                >
                  {/* Hover background slide effect */}
                  {!isActive && (
                    <motion.div
                      className="absolute inset-0 rounded-xl bg-accent/50"
                      initial={false}
                      animate={{
                        opacity: hoveredItem === item.id ? 1 : 0,
                        scaleX: hoveredItem === item.id ? 1 : 0.8,
                      }}
                      transition={{ duration: 0.2 }}
                      style={{ originX: 0 }}
                    />
                  )}
                  {/* Active indicator bar */}
                  {isActive && (
                    <motion.div
                      layoutId="activeIndicator"
                      className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 rounded-r-full bg-white/80"
                      transition={{ type: "spring", stiffness: 300, damping: 30 }}
                    />
                  )}
                  <item.icon className={`h-4 w-4 shrink-0 relative z-10 ${isActive ? "text-white" : ""}`} />
                  {!collapsed && (
                    <span className="flex-1 text-left relative z-10">{item.label}</span>
                  )}
                  {!collapsed && item.badge && (
                    <Badge variant="secondary" className="text-xs relative z-10">
                      {item.badge}
                    </Badge>
                  )}
                  {!collapsed && isNotifBadge && (
                    <Badge className="text-xs relative z-10 gradient-bg text-white badge-pulse">
                      {unreadNotifs}
                    </Badge>
                  )}
                  {collapsed && (
                    <div className="absolute left-full ml-2 px-2 py-1 bg-popover border border-border rounded-md text-xs opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity whitespace-nowrap z-50 shadow-lg">
                      {item.label}
                    </div>
                  )}
                  {collapsed && isNotifBadge && (
                    <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-red-500 badge-pulse" />
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      {/* User status indicator */}
      {!collapsed && (
        <div className="px-3 pb-2">
          <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-accent/30">
            <div className="dot-pulse" />
            <span className="text-xs text-muted-foreground">AI Online</span>
          </div>
        </div>
      )}

      {/* Upgrade card */}
      {!collapsed && (
        <div className="p-3">
          <div className="relative overflow-hidden rounded-xl gradient-bg p-4 text-white animate-gradient" style={{ backgroundSize: "200% 200%" }}>
            <div className="absolute inset-0 grid-pattern opacity-10" />
            {/* Floating sparkle decoration */}
            <motion.div
              animate={{ y: [-3, 3, -3], rotate: [0, 10, -10, 0] }}
              transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
              className="absolute top-2 right-2"
            >
              <Sparkles className="h-5 w-5 text-white/30" />
            </motion.div>
            <div className="relative">
              <div className="flex items-center gap-2 mb-1">
                <Crown className="h-4 w-4" />
                <p className="text-sm font-semibold">Upgrade to Pro</p>
              </div>
              <p className="text-xs text-white/80 mt-1">
                Unlock unlimited documents & advanced AI features
              </p>
              <Button
                size="sm"
                className="mt-3 w-full bg-white text-primary hover:bg-white/90 shadow-lg"
                onClick={() => toast.info("Upgrade flow would open here.")}
              >
                Upgrade Now
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Expand button when collapsed */}
      {collapsed && (
        <div className="p-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={onToggle}
            className="w-full hidden lg:flex"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      )}
    </div>
  );
}

interface TopBarProps {
  onMenuClick: () => void;
}

export function DashboardTopBar({ onMenuClick }: TopBarProps) {
  const { theme, setTheme } = useTheme();
  const mounted = useMounted();
  const { setDashboardView, setView } = useAppStore();
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [userInfo, setUserInfo] = useState<any>(null);

  const loadNotifications = async () => {
    try {
      const res = await fetch("/api/notifications");
      const data = await res.json();
      setNotifications(data.notifications || []);
    } catch {}
  };

  const loadUserInfo = async () => {
    try {
      const res = await fetch("/api/auth/me");
      const data = await res.json();
      if (data.user) {
        setUserInfo(data.user);
      }
    } catch {}
  };

  useEffect(() => {
    loadNotifications();
    loadUserInfo();
  }, []);

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });

      // When Clerk is enabled, sign out of the Clerk session too. Clerk's
      // frontend SDK exposes `window.Clerk.signOut` when the ClerkProvider is
      // mounted. Using the global avoids importing Clerk's React hooks (which
      // can only run inside the provider context).
      if (isClerkEnabled && typeof window !== "undefined") {
        const clerk = (window as unknown as {
          Clerk?: { signOut?: (opts?: { redirectUrl?: string }) => Promise<void> | void };
        }).Clerk;
        if (clerk?.signOut) {
          await clerk.signOut({ redirectUrl: "/" });
          return;
        }
      }

      toast.success("Logged out successfully");
      setView("landing");
    } catch {
      toast.error("Logout failed");
    }
  };

  const markAllRead = async () => {
    try {
      await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: "all", read: true }),
      });
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      toast.success("All notifications marked as read");
    } catch {
      toast.error("Failed to mark notifications as read");
    }
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  const formatTime = (date: string) => {
    const diff = Date.now() - new Date(date).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return "just now";
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    return `${days}d ago`;
  };

  const userInitial = userInfo?.name?.charAt(0) || userInfo?.email?.charAt(0) || "U";

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-border/40 glass-strong px-4 lg:px-6">
      <Button
        variant="ghost"
        size="icon"
        onClick={onMenuClick}
        className="lg:hidden"
      >
        <Menu className="h-5 w-5" />
      </Button>

      {/* Search */}
      <Button
        variant="outline"
        onClick={() => useAppStore.getState().setCommandOpen(true)}
        className="w-full max-w-md justify-start text-muted-foreground h-9 glass-input"
      >
        <Search className="h-4 w-4 mr-2" />
        <span className="flex-1 text-left">Search documents, cases, chats...</span>
        <kbd className="hidden sm:inline-flex h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] text-muted-foreground">
          <Command className="h-3 w-3" />K
        </kbd>
      </Button>

      <div className="flex-1" />

      {/* Theme toggle */}
      <Button
        variant="ghost"
        size="icon"
        onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
        className="rounded-lg"
      >
        {mounted && theme === "dark" ? (
          <Sun className="h-4 w-4" />
        ) : (
          <Moon className="h-4 w-4" />
        )}
      </Button>

      {/* Notifications */}
      <DropdownMenu open={notifOpen} onOpenChange={setNotifOpen}>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" className="relative rounded-lg">
            <Bell className="h-4 w-4" />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-red-500 badge-pulse" />
            )}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-80 max-h-[400px] overflow-hidden">
          <DropdownMenuLabel className="flex items-center justify-between">
            <span>Notifications</span>
            {unreadCount > 0 && (
              <Badge className="gradient-bg text-white text-xs badge-pulse">
                {unreadCount} new
              </Badge>
            )}
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          {notifications.length === 0 ? (
            <div className="py-8 text-center">
              <Bell className="h-8 w-8 text-muted-foreground/40 mx-auto mb-2" />
              <p className="text-xs text-muted-foreground">No notifications yet</p>
            </div>
          ) : (
            <div className="max-h-64 overflow-y-auto scrollbar-thin">
              {notifications.slice(0, 8).map((notif) => (
                <DropdownMenuItem
                  key={notif.id}
                  className="flex flex-col items-start py-3 cursor-pointer"
                >
                  <div className="flex items-center gap-2 w-full">
                    <div
                      className={`h-2 w-2 rounded-full shrink-0 ${
                        notif.type === "risk"
                          ? "bg-red-500"
                          : notif.type === "review"
                          ? "bg-emerald-500"
                          : notif.type === "comparison"
                          ? "bg-amber-500"
                          : "bg-primary"
                      }`}
                    />
                    <span className={`text-sm flex-1 truncate ${!notif.read ? "font-semibold" : ""}`}>
                      {notif.title}
                    </span>
                    <span className="text-xs text-muted-foreground shrink-0">
                      {formatTime(notif.createdAt)}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1 pl-4 line-clamp-2">
                    {notif.message}
                  </p>
                </DropdownMenuItem>
              ))}
            </div>
          )}
          {notifications.length > 0 && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="justify-center text-sm text-primary cursor-pointer"
                onClick={markAllRead}
              >
                Mark all as read
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Profile */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="relative h-9 w-9 rounded-full">
            <Avatar className="h-9 w-9 ring-2 ring-primary/20 ring-offset-2 ring-offset-background">
              <AvatarFallback className="gradient-bg text-white text-sm font-semibold">
                {userInitial.toUpperCase()}
              </AvatarFallback>
            </Avatar>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuLabel>
            <div className="flex flex-col">
              <span className="text-sm font-medium">{userInfo?.name || "User"}</span>
              <span className="text-xs text-muted-foreground font-normal">
                {userInfo?.email || "user@lexai.com"}
              </span>
            </div>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onClick={() => setDashboardView("profile")}
            className="cursor-pointer"
          >
            <User className="h-4 w-4 mr-2" />
            Profile
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() => setDashboardView("settings")}
            className="cursor-pointer"
          >
            <Settings className="h-4 w-4 mr-2" />
            Settings
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onClick={handleLogout}
            className="cursor-pointer text-red-600 focus:text-red-600"
          >
            <LogOut className="h-4 w-4 mr-2" />
            Log out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  );
}
