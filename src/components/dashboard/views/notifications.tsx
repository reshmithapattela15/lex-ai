"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Bell,
  FileText,
  CheckCircle,
  AlertTriangle,
  GitCompare,
  Settings,
  AtSign,
  CheckCheck,
  Trash2,
  Eye,
  Loader2,
  Search,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";

interface Notification {
  id: string;
  type: string;
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
}

type FilterType = "all" | "unread" | "mentions" | "documents" | "risks" | "system";

const typeConfig: Record<string, { icon: typeof FileText; color: string; bgColor: string; borderColor: string; label: string }> = {
  upload: { icon: FileText, color: "text-amber-500", bgColor: "bg-amber-500/10", borderColor: "border-l-amber-500", label: "Upload" },
  review: { icon: CheckCircle, color: "text-emerald-500", bgColor: "bg-emerald-500/10", borderColor: "border-l-emerald-500", label: "Review" },
  risk: { icon: AlertTriangle, color: "text-red-500", bgColor: "bg-red-500/10", borderColor: "border-l-red-500", label: "Risk" },
  comparison: { icon: GitCompare, color: "text-primary", bgColor: "bg-primary/10", borderColor: "border-l-primary", label: "Comparison" },
  system: { icon: Settings, color: "text-muted-foreground", bgColor: "bg-muted/50", borderColor: "border-l-muted-foreground", label: "System" },
  mention: { icon: AtSign, color: "text-primary", bgColor: "bg-primary/10", borderColor: "border-l-primary", label: "Mention" },
};

const filterOptions: { key: FilterType; label: string }[] = [
  { key: "all", label: "All" },
  { key: "unread", label: "Unread" },
  { key: "mentions", label: "Mentions" },
  { key: "documents", label: "Documents" },
  { key: "risks", label: "Risks" },
  { key: "system", label: "System" },
];

function getDateGroup(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 7) return "This Week";
  return "Earlier";
}

function formatRelativeTime(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString();
}

export function NotificationsView() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState<FilterType>("all");
  const [search, setSearch] = useState("");
  const [preferencesOpen, setPreferencesOpen] = useState(false);
  const [preferences, setPreferences] = useState({
    documentUploads: true,
    riskAlerts: true,
    reviewCompletion: true,
    teamActivity: true,
    systemNotifs: true,
    emailNotifs: false,
  });

  const loadNotifications = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (activeFilter !== "all") {
        if (activeFilter === "unread") params.set("read", "false");
        else if (activeFilter === "mentions") params.set("type", "mention");
        else if (activeFilter === "documents") params.set("type", "upload");
        else if (activeFilter === "risks") params.set("type", "risk");
        else if (activeFilter === "system") params.set("type", "system");
      }
      const res = await fetch(`/api/notifications?${params.toString()}`);
      const data = await res.json();
      setNotifications(data.notifications || []);
    } catch {
      toast.error("Failed to load notifications");
    } finally {
      setLoading(false);
    }
  }, [activeFilter]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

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
      toast.error("Failed to mark all as read");
    }
  };

  const markAsRead = async (id: string) => {
    try {
      await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, read: true }),
      });
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, read: true } : n))
      );
    } catch {
      toast.error("Failed to mark as read");
    }
  };

  const deleteNotification = async (id: string) => {
    try {
      await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, action: "delete" }),
      });
      setNotifications((prev) => prev.filter((n) => n.id !== id));
      toast.success("Notification deleted");
    } catch {
      toast.error("Failed to delete notification");
    }
  };

  const clearAll = async () => {
    try {
      await fetch("/api/notifications", { method: "DELETE" });
      setNotifications([]);
      toast.success("All notifications cleared");
    } catch {
      toast.error("Failed to clear notifications");
    }
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  // Apply search filter
  const filtered = notifications.filter((n) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      n.title.toLowerCase().includes(q) ||
      n.message.toLowerCase().includes(q) ||
      n.type.toLowerCase().includes(q)
    );
  });

  // Count by filter type
  const getCounts = useCallback(() => {
    const all = notifications.length;
    const unread = notifications.filter((n) => !n.read).length;
    const mentions = notifications.filter((n) => n.type === "mention").length;
    const documents = notifications.filter((n) => n.type === "upload" || n.type === "review").length;
    const risks = notifications.filter((n) => n.type === "risk").length;
    const system = notifications.filter((n) => n.type === "system").length;
    return { all, unread, mentions, documents, risks, system };
  }, [notifications]);

  const counts = getCounts();

  // Group by date
  const grouped: Record<string, Notification[]> = {};
  filtered.forEach((n) => {
    const group = getDateGroup(n.createdAt);
    if (!grouped[group]) grouped[group] = [];
    grouped[group].push(n);
  });

  const groupOrder = ["Today", "Yesterday", "This Week", "Earlier"];

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold tracking-tight gradient-text">
            Notification Center
          </h1>
          <p className="text-muted-foreground mt-1">
            Stay updated on document changes, risk alerts, and team activity
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {unreadCount > 0 && (
            <Badge className="gradient-bg text-white badge-pulse">
              {unreadCount} unread
            </Badge>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={markAllRead}
            disabled={unreadCount === 0}
            className="gap-1.5"
          >
            <CheckCheck className="h-4 w-4" />
            Mark All Read
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={clearAll}
            disabled={notifications.length === 0}
            className="gap-1.5 text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/30"
          >
            <Trash2 className="h-4 w-4" />
            Clear All
          </Button>
        </div>
      </div>

      {/* Filter Bar */}
      <Card className="card-hover glass-card">
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex flex-wrap gap-1.5 flex-1">
              {filterOptions.map((opt) => {
                const isActive = activeFilter === opt.key;
                const count = counts[opt.key];
                return (
                  <Button
                    key={opt.key}
                    variant={isActive ? "default" : "outline"}
                    size="sm"
                    onClick={() => setActiveFilter(opt.key)}
                    className={`text-xs h-8 rounded-full gap-1.5 ${
                      isActive ? "gradient-bg text-white border-0" : ""
                    }`}
                  >
                    {opt.label}
                    {count > 0 && (
                      <span
                        className={`inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-semibold ${
                          isActive
                            ? "bg-white/25 text-white"
                            : "bg-muted text-muted-foreground"
                        }`}
                      >
                        {count}
                      </span>
                    )}
                  </Button>
                );
              })}
            </div>
            <div className="relative sm:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search notifications..."
                className="pl-9 glass-input h-8 text-sm"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Notification List */}
      <Card className="card-hover">
        <CardContent className="p-0">
          {filtered.length === 0 ? (
            <div className="py-20 text-center">
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.3 }}
              >
                <Bell className="h-16 w-16 text-muted-foreground/30 mx-auto mb-4" />
                <p className="text-lg font-medium text-muted-foreground">
                  No notifications to show
                </p>
                <p className="text-sm text-muted-foreground/70 mt-1">
                  {search
                    ? "Try adjusting your search or filters"
                    : "You're all caught up!"}
                </p>
              </motion.div>
            </div>
          ) : (
            <div className="max-h-[600px] overflow-y-auto scrollbar-thin">
              {groupOrder.map((group) => {
                const items = grouped[group];
                if (!items || items.length === 0) return null;
                return (
                  <div key={group}>
                    {/* Group divider with label */}
                    <div className="sticky top-0 z-10 bg-card/95 backdrop-blur-sm border-b border-border/50 px-4 py-2">
                      <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                        {group}
                      </span>
                    </div>
                    <div className="divide-y divide-border/50">
                      <AnimatePresence>
                        {items.map((notif, i) => {
                          const config = typeConfig[notif.type] || typeConfig.system;
                          const IconComponent = config.icon;
                          return (
                            <motion.div
                              key={notif.id}
                              initial={{ opacity: 0, y: 10 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, x: -100, height: 0 }}
                              transition={{ delay: i * 0.03, duration: 0.25 }}
                              className={`group relative flex items-start gap-3 px-4 py-3 transition-colors hover:bg-muted/30 card-hover ${
                                !notif.read ? `${config.borderColor} border-l-3` : ""
                              }`}
                            >
                              {/* Type icon */}
                              <div
                                className={`flex h-9 w-9 items-center justify-center rounded-lg shrink-0 ${config.bgColor}`}
                              >
                                <IconComponent className={`h-4 w-4 ${config.color}`} />
                              </div>

                              {/* Content */}
                              <div className="flex-1 min-w-0">
                                <div className="flex items-start justify-between gap-2">
                                  <div className="min-w-0">
                                    <p
                                      className={`text-sm ${
                                        !notif.read
                                          ? "font-semibold text-foreground"
                                          : "font-medium text-foreground/80"
                                      }`}
                                    >
                                      {notif.title}
                                      {!notif.read && (
                                        <span className="inline-block ml-2 dot-pulse" />
                                      )}
                                    </p>
                                  </div>
                                  <span className="text-xs text-muted-foreground shrink-0 whitespace-nowrap">
                                    {formatRelativeTime(notif.createdAt)}
                                  </span>
                                </div>
                                <p className="text-sm text-muted-foreground line-clamp-2 mt-0.5">
                                  {notif.message}
                                </p>
                              </div>

                              {/* Actions */}
                              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                                {!notif.read && (
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-7 w-7"
                                    onClick={() => markAsRead(notif.id)}
                                    title="Mark as read"
                                  >
                                    <Eye className="h-3.5 w-3.5" />
                                  </Button>
                                )}
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-7 w-7 text-muted-foreground hover:text-red-600"
                                  onClick={() => deleteNotification(notif.id)}
                                  title="Delete"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </Button>
                              </div>
                            </motion.div>
                          );
                        })}
                      </AnimatePresence>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Notification Preferences */}
      <Card className="card-hover">
        <CardHeader
          className="cursor-pointer"
          onClick={() => setPreferencesOpen(!preferencesOpen)}
        >
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Settings className="h-5 w-5 text-primary" />
                Notification Preferences
              </CardTitle>
              <CardDescription className="mt-1">
                Customize which notifications you receive
              </CardDescription>
            </div>
            <Button variant="ghost" size="icon" className="shrink-0">
              {preferencesOpen ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </Button>
          </div>
        </CardHeader>
        <AnimatePresence>
          {preferencesOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="overflow-hidden"
            >
              <CardContent className="pt-0 space-y-1">
                <Separator className="mb-4" />
                {[
                  {
                    key: "documentUploads" as const,
                    label: "Document Upload Notifications",
                    description: "Get notified when documents are uploaded",
                    icon: FileText,
                    iconColor: "text-amber-500",
                  },
                  {
                    key: "riskAlerts" as const,
                    label: "Risk Alert Notifications",
                    description: "Receive alerts about detected risks",
                    icon: AlertTriangle,
                    iconColor: "text-red-500",
                  },
                  {
                    key: "reviewCompletion" as const,
                    label: "Review Completion Notifications",
                    description: "Know when contract reviews are complete",
                    icon: CheckCircle,
                    iconColor: "text-emerald-500",
                  },
                  {
                    key: "teamActivity" as const,
                    label: "Team Activity Notifications",
                    description: "Stay updated on team actions and mentions",
                    icon: AtSign,
                    iconColor: "text-primary",
                  },
                  {
                    key: "systemNotifs" as const,
                    label: "System Notifications",
                    description: "System updates and maintenance alerts",
                    icon: Settings,
                    iconColor: "text-muted-foreground",
                  },
                  {
                    key: "emailNotifs" as const,
                    label: "Email Notifications",
                    description: "Receive notification summaries via email",
                    icon: Bell,
                    iconColor: "text-primary",
                  },
                ].map((item) => (
                  <div
                    key={item.key}
                    className="flex items-center justify-between py-3 px-2 rounded-lg hover:bg-muted/30 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-muted/50">
                        <item.icon className={`h-4 w-4 ${item.iconColor}`} />
                      </div>
                      <div>
                        <p className="text-sm font-medium">{item.label}</p>
                        <p className="text-xs text-muted-foreground">
                          {item.description}
                        </p>
                      </div>
                    </div>
                    <Switch
                      checked={preferences[item.key]}
                      onCheckedChange={(checked) =>
                        setPreferences((prev) => ({
                          ...prev,
                          [item.key]: checked,
                        }))
                      }
                      className="data-[state=checked]:bg-primary"
                    />
                  </div>
                ))}
              </CardContent>
            </motion.div>
          )}
        </AnimatePresence>
      </Card>
    </div>
  );
}
