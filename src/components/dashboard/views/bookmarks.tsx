"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Bookmark,
  BookmarkIcon,
  Search,
  Trash2,
  Eye,
  FileText,
  BookOpen,
  Gavel,
  FileSignature,
  Loader2,
  Clock,
  ArrowUpDown,
  Calendar,
  X,
  Sparkles,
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
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import { toast } from "sonner";

type BookmarkType = "clause" | "term" | "case" | "notice";

interface BookmarkItem {
  id: string;
  type: BookmarkType;
  title: string;
  content: string;
  meta: Record<string, unknown>;
  createdAt: string;
}

interface TypeConfig {
  icon: typeof FileText;
  label: string;
  badgeClass: string;
  iconBg: string;
  iconColor: string;
}

const typeConfig: Record<BookmarkType, TypeConfig> = {
  clause: {
    icon: FileText,
    label: "Clause",
    badgeClass:
      "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300",
    iconBg: "bg-amber-100 dark:bg-amber-900/40",
    iconColor: "text-amber-600 dark:text-amber-400",
  },
  term: {
    icon: BookOpen,
    label: "Term",
    badgeClass:
      "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300",
    iconBg: "bg-emerald-100 dark:bg-emerald-900/40",
    iconColor: "text-emerald-600 dark:text-emerald-400",
  },
  case: {
    icon: Gavel,
    label: "Case",
    badgeClass:
      "bg-stone-100 text-stone-800 dark:bg-stone-800/40 dark:text-stone-300",
    iconBg: "bg-stone-100 dark:bg-stone-800/40",
    iconColor: "text-stone-600 dark:text-stone-300",
  },
  notice: {
    icon: FileSignature,
    label: "Notice",
    badgeClass:
      "bg-orange-100 text-orange-800 dark:bg-orange-900/40 dark:text-orange-300",
    iconBg: "bg-orange-100 dark:bg-orange-900/40",
    iconColor: "text-orange-600 dark:text-orange-400",
  },
};

type SortOption = "newest" | "oldest" | "alpha";

const sortOptions: { value: SortOption; label: string }[] = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "alpha", label: "Alphabetical" },
];

function formatRelativeTime(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo ago`;
  const years = Math.floor(months / 12);
  return `${years}y ago`;
}

function formatFullDate(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function truncate(text: string, max: number = 100): string {
  if (!text) return "";
  return text.length > max ? `${text.slice(0, max).trimEnd()}…` : text;
}

export function BookmarksView() {
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"all" | BookmarkType>("all");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<SortOption>("newest");
  const [selected, setSelected] = useState<BookmarkItem | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const loadBookmarks = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/bookmarks");
      const data = await res.json();
      if (Array.isArray(data.bookmarks)) {
        setBookmarks(data.bookmarks as BookmarkItem[]);
      }
    } catch {
      toast.error("Failed to load bookmarks");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBookmarks();
  }, [loadBookmarks]);

  const counts = useMemo(() => {
    const c = { all: bookmarks.length, clause: 0, term: 0, case: 0, notice: 0 };
    for (const b of bookmarks) {
      if (b.type in c) c[b.type as keyof typeof c] += 1;
    }
    return c;
  }, [bookmarks]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = bookmarks.filter((b) => {
      const matchesTab = activeTab === "all" || b.type === activeTab;
      if (!matchesTab) return false;
      if (!q) return true;
      return (
        b.title.toLowerCase().includes(q) ||
        (b.content || "").toLowerCase().includes(q)
      );
    });

    list = [...list].sort((a, b) => {
      if (sort === "newest") {
        return (
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
      }
      if (sort === "oldest") {
        return (
          new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        );
      }
      // alphabetical
      return a.title.localeCompare(b.title);
    });

    return list;
  }, [bookmarks, activeTab, search, sort]);

  const handleDelete = async (id: string) => {
    setDeleteId(id);
    try {
      const res = await fetch(`/api/bookmarks?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to delete");
      setBookmarks((prev) => prev.filter((b) => b.id !== id));
      if (selected?.id === id) {
        setDetailOpen(false);
        setSelected(null);
      }
      toast.success("Bookmark removed");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to delete bookmark"
      );
    } finally {
      setDeleteId(null);
    }
  };

  const openDetail = (b: BookmarkItem) => {
    setSelected(b);
    setDetailOpen(true);
  };

  const stats = [
    {
      key: "total",
      label: "Total Bookmarks",
      value: counts.all,
      icon: Bookmark,
      iconBg: "gradient-bg",
      iconColor: "text-white",
      accent: "from-amber-500/10 to-orange-500/10",
    },
    {
      key: "clause",
      label: "Clauses",
      value: counts.clause,
      icon: FileText,
      iconBg: "bg-amber-100 dark:bg-amber-900/40",
      iconColor: "text-amber-600 dark:text-amber-400",
      accent: "from-amber-500/10 to-amber-400/5",
    },
    {
      key: "term",
      label: "Terms",
      value: counts.term,
      icon: BookOpen,
      iconBg: "bg-emerald-100 dark:bg-emerald-900/40",
      iconColor: "text-emerald-600 dark:text-emerald-400",
      accent: "from-emerald-500/10 to-emerald-400/5",
    },
    {
      key: "case",
      label: "Cases",
      value: counts.case,
      icon: Gavel,
      iconBg: "bg-stone-100 dark:bg-stone-800/40",
      iconColor: "text-stone-600 dark:text-stone-300",
      accent: "from-stone-500/10 to-stone-400/5",
    },
  ];

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="space-y-2">
        <h1 className="text-2xl lg:text-3xl font-bold tracking-tight flex items-center gap-2">
          <Bookmark className="h-7 w-7 text-primary" />
          <span className="text-gradient-animated">Bookmarks &amp; Saved Items</span>
        </h1>
        <p className="text-muted-foreground">
          Save and organize your favorite clauses, dictionary terms, cases, and
          notices for quick access.
        </p>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4">
        {stats.map((stat, i) => (
          <motion.div
            key={stat.key}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.06, duration: 0.3, ease: "easeOut" }}
          >
            <Card
              className={`card-hover card-glow relative overflow-hidden bg-gradient-to-br ${stat.accent} border-border/50`}
            >
              <CardContent className="p-4 lg:p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider truncate">
                      {stat.label}
                    </p>
                    <motion.p
                      key={stat.value}
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ duration: 0.25 }}
                      className="text-2xl lg:text-3xl font-bold tracking-tight"
                    >
                      {stat.value}
                    </motion.p>
                  </div>
                  <div
                    className={`h-10 w-10 lg:h-11 lg:w-11 rounded-xl ${stat.iconBg} flex items-center justify-center shrink-0`}
                  >
                    <stat.icon className={`h-5 w-5 ${stat.iconColor}`} />
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Search + Sort */}
      <Card className="glass-card">
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search bookmarks by title or content..."
                className="pl-10 h-11 glass-input"
              />
              {search && (
                <button
                  onClick={() => setSearch("")}
                  className="absolute right-2 top-1/2 -translate-y-1/2 h-7 w-7 inline-flex items-center justify-center rounded-md text-muted-foreground hover:text-foreground hover:bg-accent/60 transition-colors"
                  aria-label="Clear search"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1.5 text-muted-foreground text-sm shrink-0">
                <ArrowUpDown className="h-4 w-4" />
                <span className="hidden sm:inline">Sort</span>
              </div>
              <Select
                value={sort}
                onValueChange={(v) => setSort(v as SortOption)}
              >
                <SelectTrigger className="w-full sm:w-[170px] h-11 glass-input">
                  <SelectValue placeholder="Sort by" />
                </SelectTrigger>
                <SelectContent>
                  {sortOptions.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Filter Tabs */}
      <Tabs
        value={activeTab}
        onValueChange={(v) => setActiveTab(v as "all" | BookmarkType)}
      >
        <TabsList className="h-auto flex-wrap">
          <TabsTrigger value="all" className="gap-1.5">
            <BookmarkIcon className="h-3.5 w-3.5" />
            All
            <Badge
              variant="secondary"
              className="ml-1 h-5 px-1.5 text-[10px] tabular-nums"
            >
              {counts.all}
            </Badge>
          </TabsTrigger>
          {(Object.keys(typeConfig) as BookmarkType[]).map((t) => {
            const cfg = typeConfig[t];
            return (
              <TabsTrigger key={t} value={t} className="gap-1.5">
                <cfg.icon className="h-3.5 w-3.5" />
                {cfg.label}
                <Badge
                  variant="secondary"
                  className="ml-1 h-5 px-1.5 text-[10px] tabular-nums"
                >
                  {counts[t]}
                </Badge>
              </TabsTrigger>
            );
          })}
        </TabsList>
      </Tabs>

      {/* Loading state */}
      {loading ? (
        <Card className="glass-card">
          <CardContent className="py-20">
            <div className="flex flex-col items-center gap-3 text-muted-foreground">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <p className="text-sm">Loading your bookmarks…</p>
            </div>
          </CardContent>
        </Card>
      ) : filtered.length === 0 ? (
        // Empty state
        <Card className="border-dashed glass-card">
          <CardContent className="py-16 lg:py-20">
            <motion.div
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.4, ease: "easeOut" }}
              className="flex flex-col items-center text-center max-w-md mx-auto"
            >
              <motion.div
                animate={{ y: [-4, 4, -4] }}
                transition={{
                  duration: 3,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
                className="relative mb-5"
              >
                <div className="absolute inset-0 blur-2xl gradient-bg opacity-20 rounded-full" />
                <div className="relative h-20 w-20 rounded-3xl gradient-bg flex items-center justify-center shadow-lg">
                  <Bookmark className="h-10 w-10 text-white" />
                </div>
              </motion.div>
              <h3 className="text-lg lg:text-xl font-semibold mb-2">
                {bookmarks.length === 0
                  ? "No bookmarks yet"
                  : "No results found"}
              </h3>
              <p className="text-sm text-muted-foreground">
                {bookmarks.length === 0
                  ? "Save clauses, dictionary terms, cases, and legal notices from across LexAI to find them here in one place."
                  : "Try a different search or filter to find your saved items."}
              </p>
              {bookmarks.length === 0 && (
                <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
                  {(
                    [
                      { type: "clause", label: "Save a clause" },
                      { type: "term", label: "Bookmark a term" },
                      { type: "case", label: "Save a case" },
                      { type: "notice", label: "Pin a notice" },
                    ] as { type: BookmarkType; label: string }[]
                  ).map((tip) => {
                    const cfg = typeConfig[tip.type];
                    return (
                      <Badge
                        key={tip.type}
                        variant="secondary"
                        className={`${cfg.badgeClass} border-0 gap-1.5 px-3 py-1`}
                      >
                        <cfg.icon className="h-3.5 w-3.5" />
                        {tip.label}
                      </Badge>
                    );
                  })}
                </div>
              )}
            </motion.div>
          </CardContent>
        </Card>
      ) : (
        // Bookmarks Grid
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          <AnimatePresence mode="popLayout">
            {filtered.map((b, i) => {
              const cfg = typeConfig[b.type] || typeConfig.clause;
              return (
                <motion.div
                  key={b.id}
                  layout
                  initial={{ opacity: 0, scale: 0.95, y: 10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: -10 }}
                  transition={{ duration: 0.25, delay: Math.min(i * 0.03, 0.3) }}
                  className="animate-scale-in"
                >
                  <Card className="card-hover card-glow h-full flex flex-col overflow-hidden">
                    <CardHeader className="pb-3">
                      <div className="flex items-start gap-3">
                        <div
                          className={`h-11 w-11 rounded-xl ${cfg.iconBg} flex items-center justify-center shrink-0`}
                        >
                          <cfg.icon className={`h-5 w-5 ${cfg.iconColor}`} />
                        </div>
                        <div className="flex-1 min-w-0 space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <Badge
                              className={`${cfg.badgeClass} border-0 text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5`}
                            >
                              {cfg.label}
                            </Badge>
                            <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                              <Clock className="h-3 w-3" />
                              {formatRelativeTime(b.createdAt)}
                            </span>
                          </div>
                          <CardTitle
                            className="text-base font-semibold leading-snug line-clamp-2"
                            title={b.title}
                          >
                            {b.title}
                          </CardTitle>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="flex-1 flex flex-col gap-3 pt-0">
                      <p className="text-sm text-muted-foreground line-clamp-3 leading-relaxed">
                        {b.content
                          ? truncate(b.content, 140)
                          : "No preview content available for this bookmark."}
                      </p>
                      <div className="mt-auto flex items-center justify-between gap-2 pt-2 border-t border-border/40">
                        <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                          <Calendar className="h-3 w-3" />
                          {formatFullDate(b.createdAt)}
                        </span>
                        <div className="flex items-center gap-1">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => openDetail(b)}
                            className="h-8 gap-1.5 text-primary hover:text-primary hover:bg-primary/10"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            View
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleDelete(b.id)}
                            disabled={deleteId === b.id}
                            className="h-8 gap-1.5 text-muted-foreground hover:text-red-600 hover:bg-red-500/10"
                          >
                            {deleteId === b.id ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Trash2 className="h-3.5 w-3.5" />
                            )}
                            Delete
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}

      {/* Detail Dialog */}
      <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
        <DialogContent className="sm:max-w-2xl max-h-[85vh] flex flex-col">
          {selected && (
            <>
              <DialogHeader>
                <div className="flex items-start gap-3 pr-8">
                  {(() => {
                    const cfg = typeConfig[selected.type] || typeConfig.clause;
                    return (
                      <div
                        className={`h-12 w-12 rounded-xl ${cfg.iconBg} flex items-center justify-center shrink-0`}
                      >
                        <cfg.icon className={`h-6 w-6 ${cfg.iconColor}`} />
                      </div>
                    );
                  })()}
                  <div className="space-y-1.5 min-w-0">
                    <DialogTitle className="text-xl leading-tight">
                      {selected.title}
                    </DialogTitle>
                    <DialogDescription className="flex items-center gap-2 flex-wrap">
                      {(() => {
                        const cfg =
                          typeConfig[selected.type] || typeConfig.clause;
                        return (
                          <Badge
                            className={`${cfg.badgeClass} border-0 text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5`}
                          >
                            {cfg.label}
                          </Badge>
                        );
                      })()}
                      <span className="inline-flex items-center gap-1 text-xs">
                        <Calendar className="h-3 w-3" />
                        {formatFullDate(selected.createdAt)}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs">
                        <Clock className="h-3 w-3" />
                        {formatRelativeTime(selected.createdAt)}
                      </span>
                    </DialogDescription>
                  </div>
                </div>
              </DialogHeader>

              {/* Metadata chips */}
              {Object.keys(selected.meta || {}).length > 0 && (
                <div className="flex flex-wrap gap-1.5 px-1">
                  {Object.entries(selected.meta)
                    .filter(
                      ([k, v]) =>
                        k !== "type" &&
                        k !== "content" &&
                        v !== null &&
                        v !== undefined &&
                        v !== ""
                    )
                    .slice(0, 8)
                    .map(([k, v]) => (
                      <Badge
                        key={k}
                        variant="secondary"
                        className="text-[10px] gap-1 font-normal"
                      >
                        <span className="text-muted-foreground">{k}:</span>
                        <span className="font-medium truncate max-w-[120px]">
                          {String(v)}
                        </span>
                      </Badge>
                    ))}
                </div>
              )}

              {/* Content */}
              <div className="flex-1 min-h-0">
                <div className="flex items-center gap-2 mb-2">
                  <div className="h-6 w-6 rounded-md bg-primary/10 flex items-center justify-center">
                    <Sparkles className="h-3.5 w-3.5 text-primary" />
                  </div>
                  <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Saved Content
                  </h4>
                </div>
                {selected.content ? (
                  <ScrollArea className="max-h-[45vh] rounded-lg border border-border/60 bg-muted/30">
                    <div className="p-4 text-sm leading-relaxed whitespace-pre-wrap">
                      {selected.content}
                    </div>
                  </ScrollArea>
                ) : (
                  <div className="rounded-lg border border-dashed border-border/60 p-6 text-center text-sm text-muted-foreground">
                    No content was saved with this bookmark.
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-border/40">
                <span className="text-xs text-muted-foreground truncate">
                  ID: <span className="font-mono">{selected.id.slice(0, 12)}…</span>
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setDetailOpen(false)}
                    className="h-9"
                  >
                    Close
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleDelete(selected.id)}
                    disabled={deleteId === selected.id}
                    className="h-9 gap-1.5 text-red-600 hover:text-red-700 hover:bg-red-500/10 border-red-200/60"
                  >
                    {deleteId === selected.id ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Trash2 className="h-3.5 w-3.5" />
                    )}
                    Delete
                  </Button>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
