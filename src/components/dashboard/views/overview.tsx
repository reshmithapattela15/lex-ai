"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  FileText,
  ShieldCheck,
  ShieldAlert,
  Users,
  MessageSquare,
  Clock,
  ArrowUpRight,
  Upload as UploadIcon,
  GitCompare,
  Activity,
  Search,
  FileSignature,
  Calendar,
  Sparkles,
  RefreshCw,
  X,
  Command,
  TrendingUp,
  TrendingDown,
  Lightbulb,
  Inbox,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
} from "recharts";
import { useAppStore } from "@/lib/store";

// ---------- Types for data fetched from the backend ----------
interface StatItem {
  label: string;
  value: number;
  suffix?: string;
  change: string | null;
  trend: "up" | "down" | "flat";
  icon: typeof FileText;
  color: string;
  goal: number;
}

interface ExpiringContract {
  name: string;
  expiryDate: string;
  daysLeft: number;
  status: "urgent" | "warning" | "normal" | "safe";
}

interface AnalyticsData {
  totals: {
    documents: number;
    chats: number;
    chatMessages: number;
    historyItems: number;
  };
  dailyActivity: Array<{
    date: string;
    documents: number;
    chats: number;
    risks: number;
    summaries: number;
  }>;
  actionDistribution: Array<{ action: string; count: number }>;
  topDocuments: Array<{
    id: string;
    title: string;
    type: string | null;
    createdAt: string;
    updatedAt: string;
  }>;
  productivity: {
    documentsThisWeek: number;
    documentsLastWeek: number;
    documentsChangePct: number | null;
    aiChatsThisWeek: number;
    aiChatsLastWeek: number;
    aiChatsChangePct: number | null;
    avgRiskScore: number | null;
  };
  streak: {
    current: number;
    longest: number;
    totalActiveDays: number;
  };
  hourlyHeatmap: number[];
}

interface DocumentListItem {
  id: string;
  title: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  docType: string | null;
  riskScore: string | null;
  riskCount: number;
  status: string;
  createdAt: string;
  updatedAt: string;
  expiryDate?: string | null;
}

// ---------- Static UI configuration (no mock data) ----------
const quickActions = [
  { icon: UploadIcon, label: "Upload Document", view: "upload" as const, color: "from-amber-500 to-orange-500" },
  { icon: MessageSquare, label: "AI Chat", view: "chat" as const, color: "from-teal-500 to-emerald-500" },
  { icon: ShieldAlert, label: "Risk Scan", view: "risk" as const, color: "from-red-500 to-rose-500" },
  { icon: GitCompare, label: "Compare", view: "compare" as const, color: "from-amber-500 to-yellow-500" },
  { icon: FileSignature, label: "Legal Notice", view: "notices" as const, color: "from-stone-500 to-amber-500" },
  { icon: Search, label: "Case Search", view: "cases" as const, color: "from-orange-500 to-red-500" },
];

const keyboardShortcuts = [
  { keys: "⌘K", label: "Search" },
  { keys: "⌘N", label: "New Chat" },
  { keys: "⌘U", label: "Upload" },
];

const insightCategoryConfig = {
  urgent: {
    label: "Urgent Action Needed",
    badgeClass: "bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20",
    dotClass: "bg-red-500",
  },
  recommended: {
    label: "Recommended",
    badgeClass: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
    dotClass: "bg-amber-500",
  },
  opportunity: {
    label: "Opportunity",
    badgeClass: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
    dotClass: "bg-emerald-500",
  },
} as const;

function getExpiryStatusConfig(status: "urgent" | "warning" | "normal" | "safe") {
  switch (status) {
    case "urgent":
      return { color: "text-red-600 dark:text-red-400", bg: "bg-red-500/10", border: "border-red-500/20", barColor: "bg-red-500", badgeClass: "bg-red-500/10 text-red-600 border-red-500/20 dark:text-red-400", label: "Urgent" };
    case "warning":
      return { color: "text-amber-600 dark:text-amber-400", bg: "bg-amber-500/10", border: "border-amber-500/20", barColor: "bg-amber-500", badgeClass: "bg-amber-500/10 text-amber-600 border-amber-500/20 dark:text-amber-400", label: "Warning" };
    case "normal":
      return { color: "text-amber-600 dark:text-amber-400", bg: "bg-amber-500/10", border: "border-amber-500/20", barColor: "bg-amber-400", badgeClass: "bg-amber-500/10 text-amber-600 border-amber-500/20 dark:text-amber-400", label: "Normal" };
    case "safe":
      return { color: "text-emerald-600 dark:text-emerald-400", bg: "bg-emerald-500/10", border: "border-emerald-500/20", barColor: "bg-emerald-500", badgeClass: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20 dark:text-emerald-400", label: "Safe" };
  }
}

function formatRelative(isoDate: string): string {
  const now = Date.now();
  const then = new Date(isoDate).getTime();
  const diff = now - then;
  const minutes = Math.floor(diff / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  const weeks = Math.floor(days / 7);
  if (weeks < 4) return `${weeks}w ago`;
  const months = Math.floor(days / 30);
  return `${months}mo ago`;
}

function formatShortDate(isoDate: string): string {
  const d = new Date(isoDate);
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return "0 KB";
  const kb = bytes / 1024;
  if (kb < 1024) return `${Math.round(kb)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(1)} MB`;
}

// ---------- Live Activity Ticker (real recent activity) ----------
function LiveActivityTicker({ documents }: { documents: DocumentListItem[] }) {
  const items = useMemo(() => {
    if (documents.length === 0) return [] as string[];
    return documents.slice(0, 6).map((doc) => {
      const verb = doc.riskCount > 0 ? "needs review" : "uploaded";
      return `${doc.title} ${verb} ${formatRelative(doc.updatedAt)}`;
    });
  }, [documents]);

  if (items.length === 0) {
    return (
      <div className="relative overflow-hidden rounded-xl glass-card py-2">
        <div className="flex items-center gap-2 px-3">
          <div className="shrink-0 flex items-center gap-1.5">
            <div className="dot-pulse" />
            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Live</span>
          </div>
          <span className="text-xs text-muted-foreground italic">
            No recent activity yet. Upload a document to get started.
          </span>
        </div>
      </div>
    );
  }

  const doubled = [...items, ...items];
  return (
    <div className="relative overflow-hidden rounded-xl glass-card py-2">
      <div className="absolute left-0 top-0 bottom-0 w-12 bg-gradient-to-r from-background to-transparent z-10 pointer-events-none" />
      <div className="absolute right-0 top-0 bottom-0 w-12 bg-gradient-to-l from-background to-transparent z-10 pointer-events-none" />
      <div className="flex items-center gap-2 px-3">
        <div className="shrink-0 flex items-center gap-1.5 z-10">
          <div className="dot-pulse" />
          <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Live</span>
        </div>
        <div className="overflow-hidden flex-1">
          <div className="animate-ticker flex items-center whitespace-nowrap">
            {doubled.map((item, i) => (
              <span key={i} className="flex items-center gap-2 mx-4 text-xs text-muted-foreground">
                <span className="text-primary/40">•</span>
                {item}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ---------- AI Document Summary (real numbers) ----------
function AISummaryCard({
  documentsCount,
  expiringCount,
  highRiskCount,
  todayCount,
}: {
  documentsCount: number;
  expiringCount: number;
  highRiskCount: number;
  todayCount: number;
}) {
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefresh = useCallback(() => {
    setIsRefreshing(true);
    setTimeout(() => setIsRefreshing(false), 1500);
  }, []);

  const hasData =
    documentsCount > 0 || expiringCount > 0 || highRiskCount > 0 || todayCount > 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.1 }}
    >
      <Card className="glass-card overflow-hidden relative">
        <div className="absolute inset-0 rounded-xl p-[1px] bg-gradient-to-r from-primary/40 via-accent/30 to-primary/10 pointer-events-none" style={{ mask: "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)", maskComposite: "exclude", WebkitMaskComposite: "xor" }} />
        <CardContent className="p-4 relative">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary/20 to-accent/20">
              <Sparkles className="h-5 w-5 text-primary animate-sparkle" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <div className="flex items-center gap-2">
                  <h4 className="text-sm font-semibold gradient-text">AI Summary</h4>
                  <Badge variant="secondary" className="text-[10px] px-1.5 py-0 bg-primary/10 text-primary border-primary/20">
                    Today
                  </Badge>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 px-2 text-muted-foreground hover:text-foreground"
                  onClick={handleRefresh}
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? "animate-spin" : ""}`} />
                </Button>
              </div>
              {hasData ? (
                <p className="text-sm text-muted-foreground leading-relaxed">
                  You have{" "}
                  {expiringCount > 0 && (
                    <>
                      <span className="font-semibold text-foreground">{expiringCount} contract{expiringCount > 1 ? "s" : ""} expiring</span>{" "}
                      this month
                      {highRiskCount > 0 || todayCount > 0 ? ", " : "."}
                    </>
                  )}
                  {highRiskCount > 0 && (
                    <>
                      <span className="font-semibold text-red-500 dark:text-red-400">{highRiskCount} high-risk clause{highRiskCount > 1 ? "s" : ""}</span>{" "}
                      need attention
                      {todayCount > 0 ? ", and " : "."}
                    </>
                  )}
                  {todayCount > 0 && (
                    <>
                      <span className="font-semibold text-emerald-600 dark:text-emerald-400">{todayCount} new document{todayCount > 1 ? "s" : ""}</span>{" "}
                      uploaded today.
                    </>
                  )}
                </p>
              ) : (
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Upload your first document to receive a personalised summary of
                  expiring contracts, high-risk clauses, and recent activity.
                </p>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

// ---------- Keyboard Shortcut Hints ----------
function KeyboardShortcuts() {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setVisible(false), 5000);
    return () => clearTimeout(timer);
  }, []);

  if (!visible) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 20, scale: 0.95 }}
        transition={{ duration: 0.3, delay: 1.5 }}
        className="fixed bottom-6 right-6 z-50 glass-strong rounded-xl p-3 shadow-xl border border-border/40"
      >
        <div className="flex items-center justify-between mb-2">
          <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Shortcuts</span>
          <Button
            variant="ghost"
            size="sm"
            className="h-5 w-5 p-0 text-muted-foreground hover:text-foreground"
            onClick={() => setVisible(false)}
          >
            <X className="h-3 w-3" />
          </Button>
        </div>
        <div className="space-y-1.5">
          {keyboardShortcuts.map((shortcut) => (
            <div key={shortcut.keys} className="flex items-center gap-2 text-xs">
              <kbd className="px-1.5 py-0.5 rounded bg-muted border border-border/60 font-mono text-[10px] text-muted-foreground">
                {shortcut.keys}
              </kbd>
              <span className="text-muted-foreground">{shortcut.label}</span>
            </div>
          ))}
        </div>
      </motion.div>
    </AnimatePresence>
  );
}

// ---------- Smart Insights (derived from real data) ----------
interface Insight {
  id: string;
  category: keyof typeof insightCategoryConfig;
  icon: typeof FileText;
  title: string;
  description: string;
  action: string;
  view: Parameters<ReturnType<typeof useAppStore.getState>["setDashboardView"]>[0];
  color: string;
}

function buildInsights(opts: {
  expiringCount: number;
  highRiskCount: number;
  documentsCount: number;
  streak: { current: number; longest: number; totalActiveDays: number };
  plan: string | undefined;
}): Insight[] {
  const insights: Insight[] = [];

  if (opts.expiringCount > 0) {
    insights.push({
      id: "expiring-contracts",
      category: "urgent",
      icon: Calendar,
      title: `${opts.expiringCount} contract${opts.expiringCount > 1 ? "s" : ""} expiring soon`,
      description: `You have ${opts.expiringCount} contract${opts.expiringCount > 1 ? "s" : ""} with upcoming expiry dates. Review and renegotiate terms before the deadline.`,
      action: "Review Contracts",
      view: "calendar",
      color: "from-red-500 to-rose-500",
    });
  }

  if (opts.highRiskCount > 0) {
    insights.push({
      id: "high-risk-clauses",
      category: "urgent",
      icon: ShieldAlert,
      title: `${opts.highRiskCount} high-risk clause${opts.highRiskCount > 1 ? "s" : ""} detected`,
      description: `${opts.highRiskCount} document${opts.highRiskCount > 1 ? "s" : ""} contain high-severity risk${opts.highRiskCount > 1 ? "s" : ""}. Open the Risk view to see suggested fixes.`,
      action: "View Risks",
      view: "risk",
      color: "from-orange-500 to-red-500",
    });
  }

  if (opts.documentsCount > 0) {
    insights.push({
      id: "ai-summary-suggestion",
      category: "recommended",
      icon: Sparkles,
      title: "Try AI Document Summarizer",
      description: "Get instant executive summaries, key clauses, and action items from your uploaded contracts.",
      action: "Try Now",
      view: "summarizer",
      color: "from-amber-500 to-yellow-500",
    });

    insights.push({
      id: "compliance-check",
      category: "recommended",
      icon: ShieldCheck,
      title: "Run a compliance check",
      description: `${opts.documentsCount} document${opts.documentsCount > 1 ? "s" : ""} in your library. Stay audit-ready by checking them against supported frameworks.`,
      action: "Check Now",
      view: "compliance",
      color: "from-emerald-500 to-green-500",
    });
  }

  if (opts.streak.current >= 2) {
    insights.push({
      id: "weekly-streak",
      category: "opportunity",
      icon: TrendingUp,
      title: `You're on a ${opts.streak.current}-day streak!`,
      description: "Maintain your productivity streak by reviewing at least one document today. Keep it up!",
      action: "View Analytics",
      view: "analytics",
      color: "from-teal-500 to-cyan-500",
    });
  }

  if (opts.plan === "free") {
    insights.push({
      id: "team-collab",
      category: "opportunity",
      icon: Users,
      title: "Invite team members",
      description: "Collaborate faster by inviting colleagues. The Pro plan includes up to 10 team seats.",
      action: "Invite",
      view: "team",
      color: "from-stone-500 to-amber-500",
    });
  }

  return insights;
}

function SmartInsightsCard({ insights }: { insights: Insight[] }) {
  const { setDashboardView } = useAppStore();
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());

  const visibleInsights = insights.filter((i) => !dismissed.has(i.id));

  const dismiss = (id: string) => {
    setDismissed((prev) => {
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  };

  if (visibleInsights.length === 0) {
    return null;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.2 }}
    >
      <Card className="glass-card overflow-hidden relative">
        <div className="absolute inset-0 rounded-xl p-[1px] bg-gradient-to-r from-primary/30 via-accent/20 to-primary/5 pointer-events-none" style={{ mask: "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)", maskComposite: "exclude", WebkitMaskComposite: "xor" }} />
        <CardHeader className="pb-3 relative">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-primary/20 to-accent/20">
                <Lightbulb className="h-4.5 w-4.5 text-primary animate-sparkle" />
              </div>
              <div>
                <CardTitle className="text-base flex items-center gap-2">
                  Smart Insights
                  <Badge variant="secondary" className="text-[10px] px-1.5 py-0 bg-primary/10 text-primary border-primary/20">
                    AI Powered
                  </Badge>
                </CardTitle>
                <CardDescription className="text-xs">
                  Personalized recommendations based on your activity
                </CardDescription>
              </div>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <span className="dot-pulse" />
              <span className="hidden sm:inline">Updated just now</span>
            </div>
          </div>
        </CardHeader>
        <CardContent className="relative">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {visibleInsights.map((insight, i) => {
              const cfg = insightCategoryConfig[insight.category];
              return (
                <motion.div
                  key={insight.id}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: i * 0.07, duration: 0.4 }}
                  className="relative group rounded-xl border border-border/40 bg-background/40 backdrop-blur-sm overflow-hidden hover:border-primary/30 transition-colors"
                >
                  <div className={`absolute inset-0 bg-gradient-to-br ${insight.color} opacity-[0.04] group-hover:opacity-[0.08] transition-opacity duration-300`} />
                  <div className={`absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b ${insight.color}`} />

                  <div className="p-3.5 relative">
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className={`flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br ${insight.color} text-white shadow-sm shrink-0`}>
                        <insight.icon className="h-4 w-4" />
                      </div>
                      <button
                        onClick={() => dismiss(insight.id)}
                        className="text-muted-foreground/50 hover:text-foreground transition-colors p-1 -m-1 rounded"
                        aria-label="Dismiss insight"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5 mb-1.5">
                      <span className={`h-1.5 w-1.5 rounded-full ${cfg.dotClass}`} />
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                        {cfg.label}
                      </span>
                    </div>

                    <h4 className="text-sm font-semibold mb-1 leading-tight">
                      {insight.title}
                    </h4>
                    <p className="text-xs text-muted-foreground leading-relaxed mb-3 line-clamp-2">
                      {insight.description}
                    </p>

                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setDashboardView(insight.view)}
                      className="w-full h-7 text-xs gap-1.5 group/btn hover:gradient-bg hover:text-white hover:border-transparent transition-all"
                    >
                      {insight.action}
                      <ArrowUpRight className="h-3 w-3 transition-transform group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5" />
                    </Button>
                  </div>
                </motion.div>
              );
            })}
          </div>

          {/* Footer with summary */}
          <div className="mt-3 pt-3 border-t border-border/30 flex items-center justify-between text-xs text-muted-foreground">
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-red-500" />
                {visibleInsights.filter((i) => i.category === "urgent").length} urgent
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                {visibleInsights.filter((i) => i.category === "recommended").length} recommended
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                {visibleInsights.filter((i) => i.category === "opportunity").length} opportunities
              </span>
            </div>
            <span className="hidden sm:inline text-[10px]">
              Dismissed: {dismissed.size} of {insights.length}
            </span>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

// ---------- Reusable empty-state component ----------
function EmptyStateCard({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
}: {
  icon: typeof FileText;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-10 px-6 text-center">
      <motion.div
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.4 }}
        className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-primary/10 to-accent/10"
      >
        <Icon className="h-6 w-6 text-muted-foreground" />
      </motion.div>
      <p className="text-sm font-medium text-foreground">{title}</p>
      <p className="mt-1 text-xs text-muted-foreground max-w-xs">{description}</p>
      {actionLabel && onAction && (
        <Button
          size="sm"
          variant="outline"
          className="mt-4"
          onClick={onAction}
        >
          {actionLabel}
        </Button>
      )}
    </div>
  );
}

// ---------- Main Overview View ----------
export function OverviewView() {
  const { setDashboardView } = useAppStore();
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [documents, setDocuments] = useState<DocumentListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function fetchData() {
      setLoading(true);
      setError(null);
      try {
        const [analyticsRes, docsRes] = await Promise.all([
          fetch("/api/analytics"),
          fetch("/api/documents/list"),
        ]);

        if (!analyticsRes.ok || !docsRes.ok) {
          throw new Error("Failed to load dashboard data");
        }

        const [analyticsData, docsData] = await Promise.all([
          analyticsRes.json() as Promise<AnalyticsData>,
          docsRes.json() as Promise<{ documents: DocumentListItem[] }>,
        ]);

        if (cancelled) return;
        setAnalytics(analyticsData);
        setDocuments(docsData.documents || []);
      } catch (err) {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "Unknown error");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    fetchData();
    return () => {
      cancelled = true;
    };
  }, []);

  // Derive expiring contracts from real documents
  const expiringContracts: ExpiringContract[] = useMemo(() => {
    const now = Date.now();
    return documents
      .filter((d) => d.expiryDate)
      .map((doc) => {
        const expiry = new Date(doc.expiryDate as string);
        const daysLeft = Math.max(0, Math.ceil((expiry.getTime() - now) / (1000 * 60 * 60 * 24)));
        const status: ExpiringContract["status"] =
          daysLeft <= 14 ? "urgent" : daysLeft <= 30 ? "warning" : daysLeft <= 90 ? "normal" : "safe";
        return {
          name: doc.title,
          expiryDate: doc.expiryDate as string,
          daysLeft,
          status,
        };
      })
      .sort((a, b) => a.daysLeft - b.daysLeft)
      .slice(0, 8);
  }, [documents]);

  // Build the stat cards from real counts
  const stats: StatItem[] = useMemo(() => {
    if (!analytics) return [];
    const totalRisks = analytics.actionDistribution.find((a) => a.action === "risk_report")?.count ?? 0;
    const docsChange = analytics.productivity.documentsChangePct;
    const chatsChange = analytics.productivity.aiChatsChangePct;
    return [
      {
        label: "Total Documents",
        value: analytics.totals.documents,
        change: docsChange === null ? null : `${docsChange >= 0 ? "+" : ""}${docsChange}%`,
        trend: docsChange === null ? "flat" : docsChange >= 0 ? "up" : "down",
        icon: FileText,
        color: "from-amber-500 to-orange-500",
        goal: Math.max(10, analytics.totals.documents + 5),
      },
      {
        label: "Contracts Reviewed",
        value: documents.filter((d) => d.riskScore !== null).length,
        change: null,
        trend: "flat",
        icon: ShieldCheck,
        color: "from-emerald-500 to-green-500",
        goal: Math.max(10, documents.length),
      },
      {
        label: "Risks Found",
        value: totalRisks,
        change: null,
        trend: "flat",
        icon: ShieldAlert,
        color: "from-red-500 to-rose-500",
        goal: Math.max(10, totalRisks),
      },
      {
        label: "AI Chats",
        value: analytics.totals.chats,
        change: chatsChange === null ? null : `${chatsChange >= 0 ? "+" : ""}${chatsChange}%`,
        trend: chatsChange === null ? "flat" : chatsChange >= 0 ? "up" : "down",
        icon: MessageSquare,
        color: "from-teal-500 to-emerald-500",
        goal: Math.max(10, analytics.totals.chats),
      },
      {
        label: "Time Saved",
        value: Math.round((analytics.totals.documents * 0.5 + analytics.totals.chats * 0.25) * 10) / 10,
        suffix: "h",
        change: null,
        trend: "flat",
        icon: Clock,
        color: "from-amber-500 to-yellow-500",
        goal: Math.max(10, Math.round(analytics.totals.documents * 0.5 + analytics.totals.chats * 0.25 + 5)),
      },
    ];
  }, [analytics, documents]);

  // Animated stat counters
  const [animatedStats, setAnimatedStats] = useState<Record<string, number>>({});
  useEffect(() => {
    if (stats.length === 0) return;
    const targets: Record<string, number> = {};
    stats.forEach((s) => {
      targets[s.label] = s.value;
    });

    const duration = 800;
    const steps = 24;
    const interval = duration / steps;
    let currentStep = 0;

    const timer = setInterval(() => {
      currentStep++;
      const progress = currentStep / steps;
      const eased = 1 - Math.pow(1 - progress, 3);
      const newStats: Record<string, number> = {};
      Object.entries(targets).forEach(([key, target]) => {
        newStats[key] = Math.round(target * eased * 10) / 10;
      });
      setAnimatedStats(newStats);
      if (currentStep >= steps) clearInterval(timer);
    }, interval);

    return () => clearInterval(timer);
  }, [stats]);

  // Activity chart data (last 7 days from analytics)
  const activityData = useMemo(() => {
    if (!analytics) return [];
    const last7 = analytics.dailyActivity.slice(-7);
    return last7.map((d) => ({
      name: formatShortDate(d.date),
      docs: d.documents,
      risks: d.risks,
      chats: d.chats,
    }));
  }, [analytics]);

  // Risk distribution from real documents
  const riskDistribution = useMemo(() => {
    const buckets = { Low: 0, Medium: 0, High: 0, Critical: 0 };
    documents.forEach((doc) => {
      if (doc.riskScore === "low") buckets.Low++;
      else if (doc.riskScore === "medium") buckets.Medium++;
      else if (doc.riskScore === "high") buckets.High++;
      else if (doc.riskScore === "critical") buckets.Critical++;
    });
    const colors: Record<keyof typeof buckets, string> = {
      Low: "#10b981",
      Medium: "#f59e0b",
      High: "#ef4444",
      Critical: "#7c2d12",
    };
    return (Object.keys(buckets) as Array<keyof typeof buckets>)
      .map((k) => ({ name: k, value: buckets[k], color: colors[k] }))
      .filter((d) => d.value > 0);
  }, [documents]);

  // Document type distribution from real documents
  const documentTypeData = useMemo(() => {
    const counts = new Map<string, number>();
    documents.forEach((doc) => {
      const type = doc.docType || doc.fileType.toUpperCase() || "Other";
      counts.set(type, (counts.get(type) ?? 0) + 1);
    });
    const palette = ["#8b4513", "#a0522d", "#cd853f", "#deb887", "#10b981", "#f59e0b"];
    return Array.from(counts.entries())
      .map(([name, count], i) => ({ name, count, fill: palette[i % palette.length] }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);
  }, [documents]);

  // Recent uploads (last 5 documents by createdAt)
  const recentUploads = useMemo(() => {
    return [...documents]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 5)
      .map((doc) => ({
        id: doc.id,
        name: doc.title,
        type: doc.docType || doc.fileType.toUpperCase(),
        size: formatBytes(doc.fileSize),
        risk: doc.riskScore
          ? doc.riskScore.charAt(0).toUpperCase() + doc.riskScore.slice(1)
          : "—",
        date: formatRelative(doc.createdAt),
      }));
  }, [documents]);

  // Recent activity derived from analytics actionDistribution + documents
  const recentActivity = useMemo(() => {
    if (!analytics) return [];
    const items: Array<{
      type: string;
      title: string;
      desc: string;
      time: string;
      icon: typeof FileText;
      color: string;
    }> = [];

    // Most recent documents uploaded
    documents.slice(0, 3).forEach((doc) => {
      items.push({
        type: "upload",
        title: doc.title,
        desc: `Uploaded • ${doc.docType || doc.fileType.toUpperCase()}`,
        time: formatRelative(doc.createdAt),
        icon: UploadIcon,
        color: "text-amber-500",
      });
    });

    // Most recent high-risk document
    const highRiskDoc = documents.find((d) => d.riskScore === "high" || d.riskScore === "critical");
    if (highRiskDoc) {
      items.push({
        type: "risk",
        title: `High risk in ${highRiskDoc.title}`,
        desc: `${highRiskDoc.riskCount} risk${highRiskDoc.riskCount !== 1 ? "s" : ""} identified`,
        time: formatRelative(highRiskDoc.updatedAt),
        icon: ShieldAlert,
        color: "text-red-500",
      });
    }

    return items.slice(0, 5);
  }, [documents, analytics]);

  // Build smart insights from real data
  const smartInsights = useMemo<Insight[]>(() => {
    if (!analytics) return [];
    const highRiskCount = documents.filter(
      (d) => d.riskScore === "high" || d.riskScore === "critical"
    ).length;
    return buildInsights({
      expiringCount: expiringContracts.length,
      highRiskCount,
      documentsCount: documents.length,
      streak: analytics.streak,
      plan: undefined, // plan is fetched separately by billing view; omit here
    });
  }, [analytics, documents, expiringContracts]);

  const todayCount = useMemo(() => {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    return documents.filter((d) => new Date(d.createdAt) >= startOfToday).length;
  }, [documents]);

  const highRiskCount = useMemo(
    () => documents.filter((d) => d.riskScore === "high" || d.riskScore === "critical").length,
    [documents]
  );

  if (loading) {
    return (
      <div className="space-y-6 max-w-7xl mx-auto mesh-bg min-h-screen p-1">
        <div className="h-24 rounded-xl skeleton-loading" />
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-32 rounded-xl skeleton-loading" />
          ))}
        </div>
        <div className="grid lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 h-80 rounded-xl skeleton-loading" />
          <div className="h-80 rounded-xl skeleton-loading" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6 max-w-7xl mx-auto mesh-bg min-h-screen p-1">
        <Card className="glass-card border-red-500/30">
          <CardContent className="p-6 text-center">
            <p className="text-sm font-medium text-red-600 dark:text-red-400">
              Failed to load dashboard data
            </p>
            <p className="mt-1 text-xs text-muted-foreground">{error}</p>
            <Button
              size="sm"
              variant="outline"
              className="mt-4"
              onClick={() => window.location.reload()}
            >
              <RefreshCw className="h-3.5 w-3.5 mr-1.5" />
              Retry
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto mesh-bg min-h-screen p-1">
      {/* Welcome Header */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div>
          <h1 className="text-fluid-3xl font-bold tracking-tight gradient-text">
            Welcome back 👋
          </h1>
          <p className="text-muted-foreground mt-1 text-fluid-base">
            Here&apos;s what&apos;s happening with your legal documents today.
          </p>
        </div>
        <Button
          onClick={() => setDashboardView("upload")}
          className="gradient-bg text-white hover:opacity-90 shadow-lg"
        >
          <UploadIcon className="h-4 w-4 mr-2" />
          Upload Document
        </Button>
      </motion.div>

      {/* Live Activity Feed Ticker */}
      <LiveActivityTicker documents={documents} />

      {/* AI Document Summary Widget */}
      <AISummaryCard
        documentsCount={documents.length}
        expiringCount={expiringContracts.length}
        highRiskCount={highRiskCount}
        todayCount={todayCount}
      />

      {/* Productivity Score + Mini Stats (real data) */}
      <div className="grid lg:grid-cols-3 gap-4">
        {/* Productivity Score Radial Gauge */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.5 }}
          className="lg:col-span-1"
        >
          <Card className="glass-card h-full">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-base">Productivity Score</CardTitle>
                  <CardDescription className="text-xs">Based on this week&apos;s activity</CardDescription>
                </div>
                {analytics && analytics.productivity.documentsChangePct !== null && (
                  <Badge
                    variant="secondary"
                    className={`gap-1 ${
                      analytics.productivity.documentsChangePct >= 0
                        ? "text-emerald-600 bg-emerald-500/10 border-emerald-500/20"
                        : "text-red-600 bg-red-500/10 border-red-500/20"
                    }`}
                  >
                    {analytics.productivity.documentsChangePct >= 0 ? (
                      <TrendingUp className="h-3 w-3" />
                    ) : (
                      <TrendingDown className="h-3 w-3" />
                    )}
                    {analytics.productivity.documentsChangePct >= 0 ? "+" : ""}
                    {analytics.productivity.documentsChangePct}%
                  </Badge>
                )}
              </div>
            </CardHeader>
            <CardContent className="flex flex-col items-center justify-center pt-2">
              {documents.length === 0 ? (
                <EmptyStateCard
                  icon={Activity}
                  title="No productivity data yet"
                  description="Upload documents to start tracking your productivity score."
                  actionLabel="Upload now"
                  onAction={() => setDashboardView("upload")}
                />
              ) : (
                <>
                  <div className="relative w-32 h-32">
                    <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                      <circle cx="50" cy="50" r="42" fill="none" stroke="currentColor" strokeWidth="8" className="text-secondary/30" />
                      <motion.circle
                        cx="50"
                        cy="50"
                        r="42"
                        fill="none"
                        stroke="url(#productivityGradient)"
                        strokeWidth="8"
                        strokeLinecap="round"
                        strokeDasharray={2 * Math.PI * 42}
                        initial={{ strokeDashoffset: 2 * Math.PI * 42 }}
                        animate={{
                          strokeDashoffset:
                            2 * Math.PI * 42 * (1 - Math.min(100, documents.length * 5) / 100),
                        }}
                        transition={{ delay: 0.5, duration: 1.2, ease: "easeOut" }}
                      />
                      <defs>
                        <linearGradient id="productivityGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                          <stop offset="0%" stopColor="#8b4513" />
                          <stop offset="50%" stopColor="#10b981" />
                          <stop offset="100%" stopColor="#f59e0b" />
                        </linearGradient>
                      </defs>
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <motion.div
                        initial={{ opacity: 0, scale: 0.5 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: 1, duration: 0.4 }}
                        className="text-3xl font-bold gradient-text"
                      >
                        {Math.min(100, documents.length * 5)}
                      </motion.div>
                      <span className="text-[10px] text-muted-foreground uppercase tracking-wider">out of 100</span>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2 w-full mt-4 text-center">
                    <div>
                      <div className="text-xs font-semibold text-emerald-600">
                        {documents.filter((d) => d.riskScore !== null).length}
                      </div>
                      <div className="text-[10px] text-muted-foreground">Reviewed</div>
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-amber-600">
                        {documents.filter((d) => d.status === "processing").length}
                      </div>
                      <div className="text-[10px] text-muted-foreground">Pending</div>
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-red-600">{highRiskCount}</div>
                      <div className="text-[10px] text-muted-foreground">High Risk</div>
                    </div>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Mini Stats Grid (real data) */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, duration: 0.5 }}
          className="lg:col-span-2 grid grid-cols-2 sm:grid-cols-3 gap-3"
        >
          {[
            {
              label: "Total Documents",
              value: analytics?.totals.documents ?? 0,
              change: analytics?.productivity.documentsChangePct !== null && analytics?.productivity.documentsChangePct !== undefined
                ? `${analytics.productivity.documentsChangePct >= 0 ? "+" : ""}${analytics.productivity.documentsChangePct}%`
                : "—",
              icon: FileText,
              color: "text-amber-600",
              bg: "bg-amber-500/10",
            },
            {
              label: "AI Chats",
              value: analytics?.totals.chats ?? 0,
              change: analytics?.productivity.aiChatsChangePct !== null && analytics?.productivity.aiChatsChangePct !== undefined
                ? `${analytics.productivity.aiChatsChangePct >= 0 ? "+" : ""}${analytics.productivity.aiChatsChangePct}%`
                : "—",
              icon: MessageSquare,
              color: "text-teal-600",
              bg: "bg-teal-500/10",
            },
            {
              label: "Avg Risk Score",
              value: analytics?.productivity.avgRiskScore !== null && analytics?.productivity.avgRiskScore !== undefined
                ? `${Math.round(analytics.productivity.avgRiskScore)}`
                : "—",
              change: "0-100",
              icon: ShieldCheck,
              color: "text-primary",
              bg: "bg-primary/10",
            },
            {
              label: "Current Streak",
              value: analytics?.streak.current ?? 0,
              change: `${analytics?.streak.longest ?? 0} best`,
              icon: Activity,
              color: "text-orange-600",
              bg: "bg-orange-500/10",
            },
            {
              label: "Active Days",
              value: analytics?.streak.totalActiveDays ?? 0,
              change: "all-time",
              icon: Calendar,
              color: "text-emerald-600",
              bg: "bg-emerald-500/10",
            },
            {
              label: "Storage Used",
              value: formatBytes(documents.reduce((acc, d) => acc + d.fileSize, 0)),
              change: "total",
              icon: Clock,
              color: "text-stone-600",
              bg: "bg-stone-500/10",
            },
          ].map((stat, i) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.4 + i * 0.05, duration: 0.3 }}
            >
              <Card className="card-hover h-full">
                <CardContent className="p-3">
                  <div className="flex items-center justify-between mb-2">
                    <div className={`flex h-7 w-7 items-center justify-center rounded-lg ${stat.bg}`}>
                      <stat.icon className={`h-3.5 w-3.5 ${stat.color}`} />
                    </div>
                    <span className="text-[10px] font-medium text-muted-foreground">{stat.change}</span>
                  </div>
                  <div className="text-lg font-bold">{stat.value}</div>
                  <div className="text-[10px] text-muted-foreground">{stat.label}</div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </motion.div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {quickActions.map((action, i) => (
          <motion.div
            key={action.label}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: i * 0.06, duration: 0.4 }}
            className="animate-scale-in"
          >
            <Card
              className="card-hover card-glow cursor-pointer border-0 overflow-hidden group relative"
              onClick={() => setDashboardView(action.view)}
            >
              <div className={`absolute inset-0 bg-gradient-to-br ${action.color} opacity-[0.08] group-hover:opacity-[0.15] transition-opacity duration-300`} />
              <CardContent className="p-4 flex flex-col items-center gap-2 relative z-10">
                <div className={`flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br ${action.color} text-white shadow-md group-hover:shadow-lg transition-shadow`}>
                  <action.icon className="h-5 w-5" />
                </div>
                <span className="text-xs font-medium text-center leading-tight">{action.label}</span>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Smart Insights & Recommendations */}
      <SmartInsightsCard insights={smartInsights} />

      {/* Enhanced Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        {stats.map((stat, i) => {
          const progressPercent = stat.goal > 0 ? Math.round((stat.value / stat.goal) * 100) : 0;
          return (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
            >
              <Card className="card-hover stat-card-border relative overflow-hidden group">
                <div
                  className={`absolute top-0 right-0 h-24 w-24 rounded-full bg-gradient-to-br ${stat.color} opacity-10 blur-2xl card-glow`}
                />
                <div className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                  <Sparkles className="h-3.5 w-3.5 text-primary/40 animate-sparkle" />
                </div>
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${stat.color} text-white shadow-md`}
                    >
                      <stat.icon className="h-5 w-5" />
                    </div>
                    {stat.change !== null && (
                      <Badge variant="secondary" className="gap-1">
                        {stat.trend === "up" ? (
                          <TrendingUp className="h-3 w-3 text-emerald-500" />
                        ) : stat.trend === "down" ? (
                          <TrendingDown className="h-3 w-3 text-red-500" />
                        ) : null}
                        <span className={stat.trend === "up" ? "text-emerald-600" : stat.trend === "down" ? "text-red-600" : "text-muted-foreground"}>
                          {stat.change}
                        </span>
                      </Badge>
                    )}
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="stat-glow inline-block">
                    <div className="text-2xl font-bold">
                      {animatedStats[stat.label] ?? stat.value}
                      {stat.suffix}
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {stat.label}
                  </p>
                  <div className="mt-2">
                    <div className="flex items-center justify-between text-[10px] text-muted-foreground mb-1">
                      <span>Monthly goal</span>
                      <span>{progressPercent}%</span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-secondary overflow-hidden">
                      <motion.div
                        className={`h-full rounded-full bg-gradient-to-r ${stat.color}`}
                        initial={{ width: 0 }}
                        animate={{ width: `${Math.min(progressPercent, 100)}%` }}
                        transition={{ delay: i * 0.05 + 0.5, duration: 0.8, ease: "easeOut" }}
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </div>

      {/* Charts Row */}
      <div className="grid lg:grid-cols-3 gap-4">
        {/* Activity Chart */}
        <Card className="lg:col-span-2 glass-card">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Weekly Activity</CardTitle>
                <CardDescription>
                  Documents, risks and chats over the past week
                </CardDescription>
              </div>
              <Badge variant="secondary" className="gap-1">
                <Activity className="h-3 w-3" />
                {documents.length > 0 ? "Live" : "Empty"}
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            {activityData.length === 0 || activityData.every((d) => d.docs === 0 && d.risks === 0 && d.chats === 0) ? (
              <EmptyStateCard
                icon={Activity}
                title="No activity yet"
                description="Upload documents and start chatting with the AI to see your weekly activity chart."
                actionLabel="Upload Document"
                onAction={() => setDashboardView("upload")}
              />
            ) : (
              <ResponsiveContainer width="100%" height={280}>
                <AreaChart data={activityData}>
                  <defs>
                    <linearGradient id="colorDocs" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#8b4513" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#8b4513" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="colorRisks" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="colorChats" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border/40" />
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "var(--popover)",
                      border: "1px solid var(--border)",
                      borderRadius: "12px",
                      fontSize: "12px",
                    }}
                  />
                  <Area type="monotone" dataKey="docs" stroke="#8b4513" fillOpacity={1} fill="url(#colorDocs)" strokeWidth={2} name="Documents" />
                  <Area type="monotone" dataKey="risks" stroke="#ef4444" fillOpacity={1} fill="url(#colorRisks)" strokeWidth={2} name="Risks" />
                  <Area type="monotone" dataKey="chats" stroke="#10b981" fillOpacity={1} fill="url(#colorChats)" strokeWidth={2} name="Chats" />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Risk Distribution */}
        <Card className="glass-card">
          <CardHeader>
            <CardTitle>Risk Distribution</CardTitle>
            <CardDescription>By severity level</CardDescription>
          </CardHeader>
          <CardContent>
            {riskDistribution.length === 0 ? (
              <EmptyStateCard
                icon={ShieldAlert}
                title="No risks detected yet"
                description="Run a risk scan on your documents to see the distribution here."
                actionLabel="Scan Documents"
                onAction={() => setDashboardView("risk")}
              />
            ) : (
              <>
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart>
                    <Pie
                      data={riskDistribution}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={80}
                      paddingAngle={3}
                      dataKey="value"
                    >
                      {riskDistribution.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "var(--popover)",
                        border: "1px solid var(--border)",
                        borderRadius: "12px",
                        fontSize: "12px",
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="grid grid-cols-2 gap-2 mt-2">
                  {riskDistribution.map((risk) => (
                    <div key={risk.name} className="flex items-center gap-2">
                      <div className="h-3 w-3 rounded-full" style={{ backgroundColor: risk.color }} />
                      <span className="text-xs text-muted-foreground">
                        {risk.name}: {risk.value}
                      </span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Document Type Distribution Bar Chart */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3, duration: 0.5 }}
      >
        <Card className="glass-card">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Document Types</CardTitle>
                <CardDescription>Distribution by category</CardDescription>
              </div>
              <Badge variant="secondary" className="gap-1">
                <FileText className="h-3 w-3" />
                {documents.length} {documents.length === 1 ? "doc" : "docs"}
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            {documentTypeData.length === 0 ? (
              <EmptyStateCard
                icon={FileText}
                title="No documents uploaded yet"
                description="Upload your first legal document to see the type distribution chart."
                actionLabel="Upload Document"
                onAction={() => setDashboardView("upload")}
              />
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart
                  data={documentTypeData}
                  layout="vertical"
                  margin={{ top: 0, right: 20, left: 10, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border/40" horizontal={false} />
                  <XAxis type="number" tick={{ fontSize: 12 }} allowDecimals={false} />
                  <YAxis type="category" dataKey="name" tick={{ fontSize: 12 }} width={90} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "var(--popover)",
                      border: "1px solid var(--border)",
                      borderRadius: "12px",
                      fontSize: "12px",
                    }}
                  />
                  <Bar dataKey="count" radius={[0, 6, 6, 0]} barSize={24}>
                    {documentTypeData.map((entry, index) => (
                      <Cell key={`bar-${index}`} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* Bottom Row - Contract Expiry + Recent Activity */}
      <div className="grid lg:grid-cols-3 gap-4">
        {/* Contract Expiry */}
        <Card className="lg:col-span-1 glass-card">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-500/10">
                  <Calendar className="h-4 w-4 text-red-500" />
                </div>
                <div>
                  <CardTitle className="text-base">Contract Expiry</CardTitle>
                  <CardDescription className="text-xs">Upcoming deadlines</CardDescription>
                </div>
              </div>
              <Button
                variant="ghost"
                size="sm"
                className="text-primary h-8 px-2"
                onClick={() => setDashboardView("calendar")}
              >
                View All
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {expiringContracts.length === 0 ? (
              <EmptyStateCard
                icon={Calendar}
                title="No expiring contracts"
                description="Documents with expiry dates will appear here so you can track upcoming deadlines."
              />
            ) : (
              <div className="space-y-3 max-h-72 overflow-y-auto scrollbar-thin">
                {expiringContracts.map((contract, i) => {
                  const config = getExpiryStatusConfig(contract.status);
                  const maxDays = 120;
                  const progressPercent = Math.max(0, Math.min(100, ((maxDays - contract.daysLeft) / maxDays) * 100));
                  return (
                    <motion.div
                      key={contract.name}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.08 }}
                      className={`p-3 rounded-xl border ${config.border} ${config.bg} space-y-2`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-medium leading-tight truncate">{contract.name}</p>
                        <Badge variant="outline" className={`shrink-0 text-[10px] px-1.5 py-0 ${config.badgeClass}`}>
                          {config.label}
                        </Badge>
                      </div>
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {contract.daysLeft} days left
                        </span>
                        <span>{formatShortDate(contract.expiryDate)}</span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-secondary overflow-hidden">
                        <motion.div
                          className={`h-full rounded-full ${config.barColor}`}
                          initial={{ width: 0 }}
                          animate={{ width: `${progressPercent}%` }}
                          transition={{ delay: i * 0.08 + 0.3, duration: 0.6, ease: "easeOut" }}
                        />
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Activity */}
        <Card className="lg:col-span-2 glass-card">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Recent Activity</CardTitle>
              <Button variant="ghost" size="sm" onClick={() => setDashboardView("history")} className="text-primary">
                View all
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {recentActivity.length === 0 ? (
              <EmptyStateCard
                icon={Inbox}
                title="No recent activity"
                description="Once you upload documents, run risk scans, or chat with the AI, your activity will appear here."
                actionLabel="Upload Document"
                onAction={() => setDashboardView("upload")}
              />
            ) : (
              <div className="space-y-3 max-h-80 overflow-y-auto scrollbar-thin">
                {recentActivity.map((activity, i) => (
                  <motion.div
                    key={`${activity.title}-${i}`}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.05 }}
                    className="flex items-start gap-3 p-3 rounded-xl hover:bg-accent/50 transition-colors cursor-pointer"
                  >
                    <div className={`flex h-9 w-9 items-center justify-center rounded-lg bg-secondary shrink-0 ${activity.color}`}>
                      <activity.icon className="h-4 w-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-medium truncate">{activity.title}</p>
                        <span className="text-xs text-muted-foreground shrink-0">{activity.time}</span>
                      </div>
                      <p className="text-xs text-muted-foreground truncate">{activity.desc}</p>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Uploads Table */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Recent Uploads</CardTitle>
              <CardDescription>Your latest documents</CardDescription>
            </div>
            <Button variant="outline" size="sm" onClick={() => setDashboardView("upload")}>
              Upload more
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {recentUploads.length === 0 ? (
            <EmptyStateCard
              icon={FileText}
              title="No documents uploaded yet"
              description="Upload PDF, DOCX, or TXT files to start analysing contracts, detecting risks, and chatting with the AI."
              actionLabel="Upload your first document"
              onAction={() => setDashboardView("upload")}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border/40">
                    <th className="text-left text-xs font-medium text-muted-foreground pb-3 pr-4">Document</th>
                    <th className="text-left text-xs font-medium text-muted-foreground pb-3 pr-4 hidden sm:table-cell">Type</th>
                    <th className="text-left text-xs font-medium text-muted-foreground pb-3 pr-4 hidden md:table-cell">Size</th>
                    <th className="text-left text-xs font-medium text-muted-foreground pb-3 pr-4">Risk</th>
                    <th className="text-right text-xs font-medium text-muted-foreground pb-3">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {recentUploads.map((doc) => (
                    <tr
                      key={doc.id}
                      className="border-b border-border/20 hover:bg-accent/30 transition-colors cursor-pointer"
                      onClick={() => setDashboardView("review")}
                    >
                      <td className="py-3 pr-4">
                        <div className="flex items-center gap-2">
                          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-secondary">
                            <FileText className="h-4 w-4 text-primary" />
                          </div>
                          <span className="text-sm font-medium">{doc.name}</span>
                        </div>
                      </td>
                      <td className="py-3 pr-4 hidden sm:table-cell">
                        <Badge variant="secondary">{doc.type}</Badge>
                      </td>
                      <td className="py-3 pr-4 hidden md:table-cell text-sm text-muted-foreground">{doc.size}</td>
                      <td className="py-3 pr-4">
                        <Badge
                          className={
                            doc.risk === "High"
                              ? "bg-red-500/10 text-red-600 border-red-500/20"
                              : doc.risk === "Medium"
                              ? "bg-amber-500/10 text-amber-600 border-amber-500/20"
                              : doc.risk === "Critical"
                              ? "bg-red-700/10 text-red-700 border-red-700/20"
                              : doc.risk === "Low"
                              ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20"
                              : "bg-secondary text-muted-foreground border-border"
                          }
                          variant="outline"
                        >
                          {doc.risk}
                        </Badge>
                      </td>
                      <td className="py-3 text-right text-sm text-muted-foreground">{doc.date}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Keyboard Shortcut Hints */}
      <KeyboardShortcuts />
    </div>
  );
}
