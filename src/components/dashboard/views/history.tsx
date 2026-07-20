"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  History,
  Upload,
  MessageSquare,
  ShieldAlert,
  GitCompare,
  FileSignature,
  Search,
  Download,
  Loader2,
  ChevronDown,
  ChevronUp,
  Filter,
  Bookmark,
  FileSearch,
  ShieldCheck,
  FileStack,
  Sparkles,
  HelpCircle,
  Languages,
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

interface HistoryItem {
  id: string;
  action: string;
  title: string;
  meta: string;
  createdAt: string;
}

const actionConfig: Record<string, { icon: any; color: string; label: string; bgColor: string }> = {
  upload: { icon: Upload, color: "text-amber-500", label: "Upload", bgColor: "bg-amber-500/10" },
  chat: { icon: MessageSquare, color: "text-teal-500", label: "Chat", bgColor: "bg-teal-500/10" },
  risk_report: { icon: ShieldAlert, color: "text-red-500", label: "Risk Report", bgColor: "bg-red-500/10" },
  comparison: { icon: GitCompare, color: "text-orange-500", label: "Comparison", bgColor: "bg-orange-500/10" },
  notice: { icon: FileSignature, color: "text-stone-500", label: "Notice", bgColor: "bg-stone-500/10" },
  search: { icon: Search, color: "text-emerald-500", label: "Search", bgColor: "bg-emerald-500/10" },
  download: { icon: Download, color: "text-amber-600", label: "Download", bgColor: "bg-amber-600/10" },
  bookmark: { icon: Bookmark, color: "text-rose-500", label: "Bookmark", bgColor: "bg-rose-500/10" },
  summarize: { icon: FileSearch, color: "text-indigo-500", label: "Summary", bgColor: "bg-indigo-500/10" },
  compliance_check: { icon: ShieldCheck, color: "text-emerald-600", label: "Compliance", bgColor: "bg-emerald-600/10" },
  template_generate: { icon: FileStack, color: "text-purple-500", label: "Template", bgColor: "bg-purple-500/10" },
  ai_insight: { icon: Sparkles, color: "text-amber-600", label: "AI Insight", bgColor: "bg-amber-600/10" },
  support_ticket: { icon: HelpCircle, color: "text-sky-500", label: "Support", bgColor: "bg-sky-500/10" },
  translate: { icon: Languages, color: "text-cyan-500", label: "Translation", bgColor: "bg-cyan-500/10" },
  default: { icon: History, color: "text-muted-foreground", label: "Activity", bgColor: "bg-muted" },
};

const actionTypes = [
  "upload", "chat", "risk_report", "comparison", "notice",
  "search", "download", "bookmark", "summarize", "compliance_check",
  "template_generate", "ai_insight", "support_ticket", "translate",
];

function getDateGroup(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 7) return "This Week";
  if (diffDays < 30) return "This Month";
  return "Earlier";
}

export function HistoryView() {
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("");
  const [activeFilters, setActiveFilters] = useState<Set<string>>(new Set());
  const [expandedItems, setExpandedItems] = useState<Set<string>>(new Set());

  useEffect(() => {
    loadHistory();
  }, []);

  const loadHistory = async () => {
    try {
      const res = await fetch("/api/history");
      const data = await res.json();
      setHistory(data.history || []);
    } catch {
    } finally {
      setLoading(false);
    }
  };

  const toggleFilter = (action: string) => {
    setActiveFilters((prev) => {
      const next = new Set(prev);
      if (next.has(action)) next.delete(action);
      else next.add(action);
      return next;
    });
  };

  const toggleExpand = (id: string) => {
    setExpandedItems((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const filtered = history.filter((h) => {
    const matchesSearch =
      h.title.toLowerCase().includes(filter.toLowerCase()) ||
      h.action.toLowerCase().includes(filter.toLowerCase());
    const matchesFilter = activeFilters.size === 0 || activeFilters.has(h.action);
    return matchesSearch && matchesFilter;
  });

  // Group by date
  const grouped: Record<string, HistoryItem[]> = {};
  filtered.forEach((item) => {
    const group = getDateGroup(item.createdAt);
    if (!grouped[group]) grouped[group] = [];
    grouped[group].push(item);
  });

  const groupOrder = ["Today", "Yesterday", "This Week", "This Month", "Earlier"];

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h1 className="text-2xl lg:text-3xl font-bold tracking-tight gradient-text">History</h1>
        <p className="text-muted-foreground mt-1">
          Your activity log across all features
        </p>
      </div>

      <Card className="card-hover">
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <CardTitle>Activity Log</CardTitle>
              <CardDescription>{history.length} total activities</CardDescription>
            </div>
            <Input
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="Search history..."
              className="sm:w-64 glass-input"
            />
          </div>
          {/* Action type filter buttons */}
          <div className="flex flex-wrap gap-1.5 pt-2">
            <Button
              variant={activeFilters.size === 0 ? "default" : "outline"}
              size="sm"
              onClick={() => setActiveFilters(new Set())}
              className={`text-xs h-7 rounded-full ${activeFilters.size === 0 ? "gradient-bg text-white" : ""}`}
            >
              All
            </Button>
            {actionTypes.map((action) => {
              const config = actionConfig[action];
              return (
                <Button
                  key={action}
                  variant={activeFilters.has(action) ? "default" : "outline"}
                  size="sm"
                  onClick={() => toggleFilter(action)}
                  className={`text-xs h-7 rounded-full gap-1 ${
                    activeFilters.has(action) ? "gradient-bg text-white" : ""
                  }`}
                >
                  <config.icon className="h-3 w-3" />
                  {config.label}
                </Button>
              );
            })}
          </div>
        </CardHeader>
        <CardContent>
          {filtered.length === 0 ? (
            <div className="py-16 text-center">
              <History className="h-12 w-12 text-muted-foreground/40 mx-auto mb-4" />
              <p className="text-muted-foreground">
                {history.length === 0
                  ? "No activity yet. Start using LexAI to build your history."
                  : "No results match your search"}
              </p>
            </div>
          ) : (
            <div className="relative">
              {/* Animated timeline line */}
              <motion.div
                className="absolute left-5 top-0 bottom-0 w-0.5 gradient-bg"
                initial={{ scaleY: 0 }}
                animate={{ scaleY: 1 }}
                transition={{ duration: 0.8, ease: "easeOut" }}
                style={{ transformOrigin: "top" }}
              />
              <div className="space-y-6">
                {groupOrder.map((group) => {
                  const items = grouped[group];
                  if (!items || items.length === 0) return null;
                  return (
                    <div key={group}>
                      <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3 pl-12">
                        {group}
                      </h3>
                      <div className="space-y-3">
                        {items.map((item, i) => {
                          const config = actionConfig[item.action] || actionConfig.default;
                          const isExpanded = expandedItems.has(item.id);
                          return (
                            <motion.div
                              key={item.id}
                              initial={{ opacity: 0, x: -20 }}
                              animate={{ opacity: 1, x: 0 }}
                              transition={{ delay: i * 0.03 }}
                              className="relative flex gap-4 items-start animate-slide-in-left"
                            >
                              <div className={`flex h-10 w-10 items-center justify-center rounded-full ${config.bgColor} border-2 border-background shrink-0 z-10`}>
                                <config.icon className={`h-4 w-4 ${config.color}`} />
                              </div>
                              <div
                                className="flex-1 pb-2 cursor-pointer group"
                                onClick={() => toggleExpand(item.id)}
                              >
                                <div className="flex items-center gap-2 mb-1 flex-wrap">
                                  <Badge variant="secondary" className={`text-xs ${config.bgColor} ${config.color} border-0`}>
                                    {config.label}
                                  </Badge>
                                  <span className="text-xs text-muted-foreground">
                                    {new Date(item.createdAt).toLocaleString()}
                                  </span>
                                  <ChevronDown className={`h-3 w-3 text-muted-foreground transition-transform ${isExpanded ? "rotate-180" : ""}`} />
                                </div>
                                <p className="text-sm font-medium group-hover:text-primary transition-colors">{item.title}</p>
                                {/* Expandable detail */}
                                <AnimatePresence>
                                  {isExpanded && item.meta && (
                                    <motion.div
                                      initial={{ height: 0, opacity: 0 }}
                                      animate={{ height: "auto", opacity: 1 }}
                                      exit={{ height: 0, opacity: 0 }}
                                      transition={{ duration: 0.2 }}
                                      className="overflow-hidden"
                                    >
                                      <p className="text-sm text-muted-foreground mt-1 p-2 rounded-lg bg-muted/50">
                                        {item.meta}
                                      </p>
                                    </motion.div>
                                  )}
                                </AnimatePresence>
                              </div>
                            </motion.div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
