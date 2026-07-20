"use client";

import { useEffect, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  FileText,
  ShieldCheck,
  ShieldAlert,
  Users,
  MessageSquare,
  Clock,
  ArrowUpRight,
  FileWarning,
  CheckCircle2,
  Upload as UploadIcon,
  GitCompare,
  Activity,
  AlertTriangle,
  Lightbulb,
  Search,
  FileSignature,
  Calendar,
  Eye,
  Sparkles,
  RefreshCw,
  X,
  Command,
  TrendingUp,
  TrendingDown,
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

const stats = [
  {
    label: "Total Documents",
    value: 24,
    change: "+12%",
    icon: FileText,
    color: "from-amber-500 to-orange-500",
    goal: 30,
    trend: "up" as const,
  },
  {
    label: "Contracts Reviewed",
    value: 18,
    change: "+8%",
    icon: ShieldCheck,
    color: "from-emerald-500 to-green-500",
    goal: 25,
    trend: "up" as const,
  },
  {
    label: "Risks Found",
    value: 47,
    change: "+23%",
    icon: ShieldAlert,
    color: "from-red-500 to-rose-500",
    goal: 50,
    trend: "up" as const,
  },
  {
    label: "AI Chats",
    value: 156,
    change: "+45%",
    icon: MessageSquare,
    color: "from-teal-500 to-emerald-500",
    goal: 200,
    trend: "up" as const,
  },
  {
    label: "Time Saved",
    value: 32,
    suffix: "h",
    change: "+15%",
    icon: Clock,
    color: "from-amber-500 to-yellow-500",
    goal: 40,
    trend: "up" as const,
  },
];

const quickActions = [
  { icon: UploadIcon, label: "Upload Document", view: "upload" as const, color: "from-amber-500 to-orange-500" },
  { icon: MessageSquare, label: "AI Chat", view: "chat" as const, color: "from-teal-500 to-emerald-500" },
  { icon: ShieldAlert, label: "Risk Scan", view: "risk" as const, color: "from-red-500 to-rose-500" },
  { icon: GitCompare, label: "Compare", view: "compare" as const, color: "from-amber-500 to-yellow-500" },
  { icon: FileSignature, label: "Legal Notice", view: "notices" as const, color: "from-stone-500 to-amber-500" },
  { icon: Search, label: "Case Search", view: "cases" as const, color: "from-orange-500 to-red-500" },
];

const fallbackExpiringContracts = [
  { name: "Service Agreement - ABC Corp", expiryDate: "2025-02-15", daysLeft: 12, status: "urgent" as const },
  { name: "NDA - XYZ Ltd", expiryDate: "2025-03-01", daysLeft: 26, status: "warning" as const },
  { name: "Employment Contract - J. Smith", expiryDate: "2025-04-10", daysLeft: 66, status: "normal" as const },
  { name: "Lease Agreement - Office Space", expiryDate: "2025-05-20", daysLeft: 106, status: "safe" as const },
];

const activityData = [
  { name: "Mon", docs: 4, risks: 8, chats: 12 },
  { name: "Tue", docs: 6, risks: 12, chats: 18 },
  { name: "Wed", docs: 3, risks: 6, chats: 9 },
  { name: "Thu", docs: 8, risks: 15, chats: 22 },
  { name: "Fri", docs: 5, risks: 9, chats: 16 },
  { name: "Sat", docs: 2, risks: 3, chats: 7 },
  { name: "Sun", docs: 4, risks: 7, chats: 11 },
];

const riskDistribution = [
  { name: "Low", value: 28, color: "#10b981" },
  { name: "Medium", value: 12, color: "#f59e0b" },
  { name: "High", value: 5, color: "#ef4444" },
  { name: "Critical", value: 2, color: "#7c2d12" },
];

const documentTypeData = [
  { name: "NDA", count: 8, fill: "#8b4513" },
  { name: "Employment", count: 5, fill: "#a0522d" },
  { name: "Service", count: 4, fill: "#cd853f" },
  { name: "Lease", count: 3, fill: "#deb887" },
  { name: "Partnership", count: 2, fill: "#10b981" },
];

const recentActivity = [
  {
    type: "upload",
    title: "NDA_Agreement.pdf",
    desc: "Uploaded and analyzed",
    time: "2 minutes ago",
    icon: UploadIcon,
    color: "text-amber-500",
  },
  {
    type: "risk",
    title: "High risk detected",
    desc: "Service_Agreement.docx - Unlimited liability",
    time: "1 hour ago",
    icon: FileWarning,
    color: "text-red-500",
  },
  {
    type: "review",
    title: "Contract review complete",
    desc: "Employment_Contract.pdf - 12 clauses explained",
    time: "3 hours ago",
    icon: CheckCircle2,
    color: "text-emerald-500",
  },
  {
    type: "comparison",
    title: "Contracts compared",
    desc: "Vendor_Agreement_v1 vs v2",
    time: "5 hours ago",
    icon: GitCompare,
    color: "text-amber-500",
  },
  {
    type: "chat",
    title: "AI Chat started",
    desc: "Asked about payment terms in Lease.pdf",
    time: "Yesterday",
    icon: MessageSquare,
    color: "text-teal-500",
  },
];

const recentUploads = [
  { name: "NDA_Agreement.pdf", type: "NDA", size: "245 KB", risk: "Low", date: "2m ago" },
  { name: "Service_Agreement.docx", type: "Service", size: "180 KB", risk: "High", date: "1h ago" },
  { name: "Employment_Contract.pdf", type: "Employment", size: "320 KB", risk: "Medium", date: "3h ago" },
  { name: "Vendor_Terms.txt", type: "Terms", size: "45 KB", risk: "Low", date: "5h ago" },
];

const legalTip = "Always include a force majeure clause in your contracts to protect against unforeseen circumstances that prevent fulfillment of obligations.";

const liveActivityFeed = [
  "NDA_Agreement.pdf was analyzed 2m ago",
  "Risk detected in Service_Agreement.docx",
  "Contract review completed for Employment_Contract.pdf",
  "Vendor_Agreement_v1 vs v2 compared",
  "New clause suggestion generated",
  "Lease Agreement uploaded",
];

const keyboardShortcuts = [
  { keys: "⌘K", label: "Search" },
  { keys: "⌘N", label: "New Chat" },
  { keys: "⌘U", label: "Upload" },
];

const smartInsights = [
  {
    id: "expiring-nda",
    category: "urgent" as const,
    icon: AlertTriangle,
    title: "NDA expires in 12 days",
    description: "Service Agreement with ABC Corp auto-renews on Feb 15. Review and renegotiate terms before deadline.",
    action: "Review Contract",
    view: "documents" as const,
    color: "from-red-500 to-rose-500",
    accent: "red",
  },
  {
    id: "high-risk-clause",
    category: "urgent" as const,
    icon: ShieldAlert,
    title: "Unlimited liability detected",
    description: "Vendor_Agreement.docx contains an uncapped liability clause. AI suggests adding a $1M liability cap.",
    action: "View Risk",
    view: "risk" as const,
    color: "from-orange-500 to-red-500",
    accent: "orange",
  },
  {
    id: "ai-summary-suggestion",
    category: "recommended" as const,
    icon: Sparkles,
    title: "Try AI Document Summarizer",
    description: "Get instant executive summaries, key clauses, and action items from your uploaded contracts.",
    action: "Try Now",
    view: "summarizer" as const,
    color: "from-amber-500 to-yellow-500",
    accent: "amber",
  },
  {
    id: "compliance-check",
    category: "recommended" as const,
    icon: ShieldCheck,
    title: "Run compliance check",
    description: "3 documents haven't been checked against GDPR/SOC 2. Stay audit-ready with one click.",
    action: "Check Now",
    view: "compliance" as const,
    color: "from-emerald-500 to-green-500",
    accent: "emerald",
  },
  {
    id: "weekly-streak",
    category: "opportunity" as const,
    icon: TrendingUp,
    title: "You're on a 5-day streak!",
    description: "Maintain your productivity streak by reviewing at least 1 document today. Keep it up!",
    action: "View Analytics",
    view: "analytics" as const,
    color: "from-teal-500 to-cyan-500",
    accent: "teal",
  },
  {
    id: "team-collab",
    category: "opportunity" as const,
    icon: Users,
    title: "Invite team members",
    description: "Collaborate faster by inviting colleagues. Pro plan includes up to 10 team seats.",
    action: "Invite",
    view: "team" as const,
    color: "from-indigo-500 to-purple-500",
    accent: "indigo",
  },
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
};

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

/* ───── Live Activity Ticker ───── */
function LiveActivityTicker() {
  const items = [...liveActivityFeed, ...liveActivityFeed];
  return (
    <div className="relative overflow-hidden rounded-xl glass-card py-2">
      {/* Left gradient overlay */}
      <div className="absolute left-0 top-0 bottom-0 w-12 bg-gradient-to-r from-background to-transparent z-10 pointer-events-none" />
      {/* Right gradient overlay */}
      <div className="absolute right-0 top-0 bottom-0 w-12 bg-gradient-to-l from-background to-transparent z-10 pointer-events-none" />
      <div className="flex items-center gap-2 px-3">
        <div className="shrink-0 flex items-center gap-1.5 z-10">
          <div className="dot-pulse" />
          <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Live</span>
        </div>
        <div className="overflow-hidden flex-1">
          <div className="animate-ticker flex items-center whitespace-nowrap">
            {items.map((item, i) => (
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

/* ───── AI Document Summary ───── */
function AISummaryCard() {
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefresh = useCallback(() => {
    setIsRefreshing(true);
    setTimeout(() => setIsRefreshing(false), 1500);
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.1 }}
    >
      <Card className="glass-card overflow-hidden relative">
        {/* Gradient border effect */}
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
              <p className="text-sm text-muted-foreground leading-relaxed">
                You have <span className="font-semibold text-foreground">3 contracts expiring</span> this month,{" "}
                <span className="font-semibold text-red-500 dark:text-red-400">2 high-risk clauses</span> need attention, and{" "}
                <span className="font-semibold text-emerald-600 dark:text-emerald-400">1 new document</span> was uploaded today.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

/* ───── Keyboard Shortcut Hints ───── */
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

/* ───── Smart Insights & Recommendations ───── */
function SmartInsightsCard() {
  const { setDashboardView } = useAppStore();
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());

  const visibleInsights = smartInsights.filter((i) => !dismissed.has(i.id));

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
                  {/* Gradient overlay on hover */}
                  <div className={`absolute inset-0 bg-gradient-to-br ${insight.color} opacity-[0.04] group-hover:opacity-[0.08] transition-opacity duration-300`} />
                  {/* Left accent bar */}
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
              Dismissed: {dismissed.size} of {smartInsights.length}
            </span>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

export function OverviewView() {
  const { setDashboardView } = useAppStore();
  const [animatedStats, setAnimatedStats] = useState<Record<string, number>>({});
  const [expiringContracts, setExpiringContracts] = useState(fallbackExpiringContracts);
  const [summaryRefreshKey, setSummaryRefreshKey] = useState(0);

  // Fetch real documents for expiry tracker
  useEffect(() => {
    async function fetchDocuments() {
      try {
        const res = await fetch("/api/documents/list");
        if (res.ok) {
          const data = await res.json();
          const docs = data.documents as Array<{ id: string; originalName: string; expiryDate?: string | null }>;
          const withExpiry = docs.filter((d) => d.expiryDate);
          if (withExpiry.length > 0) {
            const now = new Date();
            const contracts = withExpiry.map((doc) => {
              const expiry = new Date(doc.expiryDate!);
              const daysLeft = Math.max(0, Math.ceil((expiry.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)));
              const status: "urgent" | "warning" | "normal" | "safe" = daysLeft <= 14 ? "urgent" : daysLeft <= 30 ? "warning" : daysLeft <= 90 ? "normal" : "safe";
              return {
                name: doc.originalName,
                expiryDate: doc.expiryDate!,
                daysLeft,
                status,
              };
            });
            setExpiringContracts(contracts);
          }
        }
      } catch {
        // Fallback data already set
      }
    }
    fetchDocuments();
  }, []);

  // Animate stats
  useEffect(() => {
    const targets: Record<string, number> = {};
    stats.forEach((s) => {
      targets[s.label] = s.value as number;
    });

    const duration = 1000;
    const steps = 30;
    const interval = duration / steps;
    let currentStep = 0;

    const timer = setInterval(() => {
      currentStep++;
      const progress = currentStep / steps;
      const eased = 1 - Math.pow(1 - progress, 3);
      const newStats: Record<string, number> = {};
      Object.entries(targets).forEach(([key, target]) => {
        newStats[key] = Math.round(target * eased);
      });
      setAnimatedStats(newStats);
      if (currentStep >= steps) clearInterval(timer);
    }, interval);

    return () => clearInterval(timer);
  }, []);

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

      {/* F. Live Activity Feed Ticker */}
      <LiveActivityTicker />

      {/* A. AI Document Summary Widget */}
      <AISummaryCard key={summaryRefreshKey} />

      {/* Productivity Score + Mini Stats */}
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
                  <CardDescription className="text-xs">This week vs last week</CardDescription>
                </div>
                <Badge variant="secondary" className="gap-1 text-emerald-600 bg-emerald-500/10 border-emerald-500/20">
                  <TrendingUp className="h-3 w-3" />
                  +18%
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="flex flex-col items-center justify-center pt-2">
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
                    animate={{ strokeDashoffset: 2 * Math.PI * 42 * (1 - 0.78) }}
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
                    78
                  </motion.div>
                  <span className="text-[10px] text-muted-foreground uppercase tracking-wider">out of 100</span>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2 w-full mt-4 text-center">
                <div>
                  <div className="text-xs font-semibold text-emerald-600">12</div>
                  <div className="text-[10px] text-muted-foreground">Reviewed</div>
                </div>
                <div>
                  <div className="text-xs font-semibold text-amber-600">8</div>
                  <div className="text-[10px] text-muted-foreground">Pending</div>
                </div>
                <div>
                  <div className="text-xs font-semibold text-red-600">3</div>
                  <div className="text-[10px] text-muted-foreground">Overdue</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Mini Stats Grid */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, duration: 0.5 }}
          className="lg:col-span-2 grid grid-cols-2 sm:grid-cols-3 gap-3"
        >
          {[
            { label: "Avg Review Time", value: "4.2m", change: "-32%", icon: Clock, color: "text-emerald-600", bg: "bg-emerald-500/10" },
            { label: "Risk Mitigation", value: "87%", change: "+12%", icon: ShieldCheck, color: "text-amber-600", bg: "bg-amber-500/10" },
            { label: "AI Accuracy", value: "98.4%", change: "+2.1%", icon: Sparkles, color: "text-primary", bg: "bg-primary/10" },
            { label: "Active Matters", value: "14", change: "+3", icon: FileText, color: "text-teal-600", bg: "bg-teal-500/10" },
            { label: "Team Members", value: "6", change: "+1", icon: MessageSquare, color: "text-orange-600", bg: "bg-orange-500/10" },
            { label: "Storage Used", value: "1.2 GB", change: "of 10 GB", icon: Activity, color: "text-purple-600", bg: "bg-purple-500/10" },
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
      <SmartInsightsCard />

      {/* C. Enhanced Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        {stats.map((stat, i) => {
          const progressPercent = Math.round((stat.value / stat.goal) * 100);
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
                {/* Sparkle decoration top-right */}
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
                    <Badge variant="secondary" className="gap-1">
                      {stat.trend === "up" ? (
                        <TrendingUp className="h-3 w-3 text-emerald-500" />
                      ) : (
                        <TrendingDown className="h-3 w-3 text-red-500" />
                      )}
                      <span className={stat.trend === "up" ? "text-emerald-600" : "text-red-600"}>
                        {stat.change}
                      </span>
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="stat-glow inline-block">
                    <div className="text-2xl font-bold">
                      {animatedStats[stat.label] ?? 0}
                      {stat.suffix}
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {stat.label}
                  </p>
                  {/* Progress bar under stat */}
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

      {/* Charts Row - with glass card effect */}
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
                Live
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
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
                <YAxis tick={{ fontSize: 12 }} />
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
          </CardContent>
        </Card>

        {/* Risk Distribution */}
        <Card className="glass-card">
          <CardHeader>
            <CardTitle>Risk Distribution</CardTitle>
            <CardDescription>By severity level</CardDescription>
          </CardHeader>
          <CardContent>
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
          </CardContent>
        </Card>
      </div>

      {/* B. Document Type Distribution Bar Chart */}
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
                22 docs
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart
                data={documentTypeData}
                layout="vertical"
                margin={{ top: 0, right: 20, left: 10, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" className="stroke-border/40" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 12 }} />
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
          </CardContent>
        </Card>
      </motion.div>

      {/* Bottom Row - Contract Expiry + Recent Activity */}
      <div className="grid lg:grid-cols-3 gap-4">
        {/* D. Enhanced Contract Expiry Tracker */}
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
              <Button variant="ghost" size="sm" className="text-primary h-8 px-2">
                <Eye className="h-3.5 w-3.5 mr-1" />
                View All
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {expiringContracts.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <Calendar className="h-10 w-10 text-muted-foreground/40 mb-3" />
                <p className="text-sm text-muted-foreground">No expiring contracts</p>
                <p className="text-xs text-muted-foreground/60 mt-1">Upload documents with expiry dates to track them here</p>
              </div>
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
                        <span>{contract.expiryDate}</span>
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
            <div className="space-y-3 max-h-80 overflow-y-auto scrollbar-thin">
              {recentActivity.map((activity, i) => (
                <motion.div
                  key={i}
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
                {recentUploads.map((doc, i) => (
                  <tr
                    key={i}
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
                            : "bg-emerald-500/10 text-emerald-600 border-emerald-500/20"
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
        </CardContent>
      </Card>

      {/* Legal Tip of the Day */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6, duration: 0.5 }}
      >
        <Card className="border-amber-500/20 bg-gradient-to-r from-amber-500/5 via-transparent to-emerald-500/5 overflow-hidden">
          <CardContent className="p-4">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600">
                <Lightbulb className="h-5 w-5" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <h4 className="text-sm font-semibold">Legal Tip of the Day</h4>
                  <Badge variant="secondary" className="text-[10px] px-1.5 py-0 bg-amber-500/10 text-amber-600 border-amber-500/20">
                    AI Generated
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {legalTip}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* E. Keyboard Shortcut Hints */}
      <KeyboardShortcuts />
    </div>
  );
}
