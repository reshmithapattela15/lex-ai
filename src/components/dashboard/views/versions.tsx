"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  GitBranch,
  FileText,
  Clock,
  Edit3,
  ShieldAlert,
  Languages,
  Plus,
  Minus,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  Loader2,
  FileClock,
  Activity,
  Calendar,
  Users,
  ArrowLeftRight,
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";

// ─── Types ───────────────────────────────────────────────

type ChangeType = "Created" | "Modified" | "Annotated" | "Risk Updated" | "Translated";

interface DiffLine {
  type: "added" | "removed" | "unchanged";
  content: string;
  lineNumber: number;
}

interface DocumentVersion {
  id: string;
  versionNumber: number;
  timestamp: string;
  author: string;
  changeType: ChangeType;
  changeSummary: string;
  content: string;
  diff: DiffLine[];
}

interface VersionStats {
  totalDocuments: number;
  totalVersions: number;
  latestUpdate: string | null;
  activeEdits: number;
}

// ─── Change type configs ─────────────────────────────────

const changeTypeConfig: Record<ChangeType, {
  icon: typeof Plus;
  dotColor: string;
  bgColor: string;
  textColor: string;
  borderColor: string;
}> = {
  Created: {
    icon: Plus,
    dotColor: "bg-emerald-500",
    bgColor: "bg-emerald-500/10",
    textColor: "text-emerald-600 dark:text-emerald-400",
    borderColor: "border-emerald-500/20",
  },
  Modified: {
    icon: Edit3,
    dotColor: "bg-amber-500",
    bgColor: "bg-amber-500/10",
    textColor: "text-amber-600 dark:text-amber-400",
    borderColor: "border-amber-500/20",
  },
  Annotated: {
    icon: FileText,
    dotColor: "bg-blue-500",
    bgColor: "bg-blue-500/10",
    textColor: "text-blue-600 dark:text-blue-400",
    borderColor: "border-blue-500/20",
  },
  "Risk Updated": {
    icon: ShieldAlert,
    dotColor: "bg-red-500",
    bgColor: "bg-red-500/10",
    textColor: "text-red-600 dark:text-red-400",
    borderColor: "border-red-500/20",
  },
  Translated: {
    icon: Languages,
    dotColor: "bg-purple-500",
    bgColor: "bg-purple-500/10",
    textColor: "text-purple-600 dark:text-purple-400",
    borderColor: "border-purple-500/20",
  },
};

// ─── Skeleton ─────────────────────────────────────────────

function SkeletonCard() {
  return (
    <Card className="glass-card card-hover">
      <CardContent className="p-6">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl gradient-bg animate-pulse opacity-50" />
          <div className="flex-1 space-y-2">
            <div className="h-3 w-24 rounded bg-muted animate-pulse" />
            <div className="h-5 w-16 rounded bg-muted animate-pulse" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function SkeletonTimeline() {
  return (
    <Card className="glass-card card-hover">
      <CardHeader>
        <div className="h-5 w-40 rounded bg-muted animate-pulse" />
        <div className="h-3 w-56 rounded bg-muted animate-pulse mt-2" />
      </CardHeader>
      <CardContent>
        <div className="space-y-6">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="flex gap-4 items-start">
              <div className="h-10 w-10 rounded-full bg-muted animate-pulse shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="h-3 w-32 rounded bg-muted animate-pulse" />
                <div className="h-4 w-64 rounded bg-muted animate-pulse" />
                <div className="h-3 w-48 rounded bg-muted animate-pulse" />
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

// ─── Main Component ──────────────────────────────────────

export function VersionsView() {
  const [documents, setDocuments] = useState<any[]>([]);
  const [selectedDocId, setSelectedDocId] = useState<string>("");
  const [versions, setVersions] = useState<DocumentVersion[]>([]);
  const [stats, setStats] = useState<VersionStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [versionsLoading, setVersionsLoading] = useState(false);
  const [expandedVersion, setExpandedVersion] = useState<string | null>(null);
  const [comparing, setComparing] = useState(false);
  const [compareFrom, setCompareFrom] = useState<number | null>(null);
  const [compareTo, setCompareTo] = useState<number | null>(null);
  const [currentDiffIndex, setCurrentDiffIndex] = useState(0);

  // Load documents and stats
  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [docsRes, statsRes] = await Promise.all([
        fetch("/api/documents/list"),
        fetch("/api/versions"),
      ]);
      const docsData = await docsRes.json();
      const statsData = await statsRes.json();
      setDocuments(docsData.documents || []);
      setStats(statsData.stats || null);
    } catch {
      toast.error("Failed to load data");
    } finally {
      setLoading(false);
    }
  };

  // Load versions when document selected
  const loadVersions = useCallback(async (docId: string) => {
    setVersionsLoading(true);
    setExpandedVersion(null);
    setComparing(false);
    setCompareFrom(null);
    setCompareTo(null);
    try {
      const res = await fetch(`/api/versions?documentId=${docId}`);
      const data = await res.json();
      setVersions(data.versions || []);
    } catch {
      toast.error("Failed to load version history");
      setVersions([]);
    } finally {
      setVersionsLoading(false);
    }
  }, []);

  const handleDocSelect = (docId: string) => {
    setSelectedDocId(docId);
    if (docId) {
      loadVersions(docId);
    } else {
      setVersions([]);
    }
  };

  const toggleExpand = (id: string) => {
    setExpandedVersion((prev) => (prev === id ? null : id));
  };

  // Start comparison between two versions
  const startCompare = (fromVersion: number, toVersion: number) => {
    setCompareFrom(fromVersion);
    setCompareTo(toVersion);
    setComparing(true);
    setCurrentDiffIndex(0);
  };

  // Get diff lines for comparison
  const comparisonData = useMemo(() => {
    if (!comparing || compareFrom === null || compareTo === null) return null;
    const fromV = versions.find((v) => v.versionNumber === compareFrom);
    const toV = versions.find((v) => v.versionNumber === compareTo);
    if (!fromV || !toV) return null;

    const fromLines = fromV.content.split("\n");
    const toLines = toV.content.split("\n");

    // Simple line-by-line diff
    const maxLen = Math.max(fromLines.length, toLines.length);
    const allDiffs: DiffLine[] = [];
    const changeIndices: number[] = [];

    for (let i = 0; i < maxLen; i++) {
      const fromLine = fromLines[i] ?? "";
      const toLine = toLines[i] ?? "";

      if (i >= fromLines.length) {
        allDiffs.push({ type: "added", content: toLine, lineNumber: i + 1 });
        changeIndices.push(allDiffs.length - 1);
      } else if (i >= toLines.length) {
        allDiffs.push({ type: "removed", content: fromLine, lineNumber: i + 1 });
        changeIndices.push(allDiffs.length - 1);
      } else if (fromLine !== toLine) {
        allDiffs.push({ type: "removed", content: fromLine, lineNumber: i + 1 });
        changeIndices.push(allDiffs.length - 1);
        allDiffs.push({ type: "added", content: toLine, lineNumber: i + 1 });
      } else {
        allDiffs.push({ type: "unchanged", content: fromLine, lineNumber: i + 1 });
      }
    }

    return { allDiffs, changeIndices, fromContent: fromV.content, toContent: toV.content };
  }, [comparing, compareFrom, compareTo, versions]);

  const navigateDiff = (direction: "prev" | "next") => {
    if (!comparisonData) return;
    const { changeIndices } = comparisonData;
    if (changeIndices.length === 0) return;
    if (direction === "next") {
      setCurrentDiffIndex((prev) => (prev + 1) % changeIndices.length);
    } else {
      setCurrentDiffIndex((prev) => (prev - 1 + changeIndices.length) % changeIndices.length);
    }
  };

  // ─── Render ────────────────────────────────────────────

  if (loading) {
    return (
      <div className="space-y-6 max-w-6xl mx-auto">
        <div>
          <div className="h-8 w-64 rounded bg-muted animate-pulse" />
          <div className="h-4 w-96 rounded bg-muted animate-pulse mt-2" />
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
        <SkeletonTimeline />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-2xl lg:text-3xl font-bold tracking-tight gradient-text">
          Document Versions
        </h1>
        <p className="text-muted-foreground mt-1">
          Track changes, compare versions, and review document history
        </p>
      </div>

      {/* Document Selector */}
      <Card className="glass-card card-hover">
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
            <div className="flex items-center gap-2 shrink-0">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl gradient-bg shadow-md">
                <FileClock className="h-4 w-4 text-white" />
              </div>
              <span className="text-sm font-semibold">Select Document</span>
            </div>
            <Select value={selectedDocId} onValueChange={handleDocSelect}>
              <SelectTrigger className="w-full sm:w-80 glass-input">
                <FileText className="h-4 w-4 mr-2 text-muted-foreground" />
                <SelectValue placeholder="Choose a document to view versions..." />
              </SelectTrigger>
              <SelectContent>
                {documents.map((doc) => (
                  <SelectItem key={doc.id} value={doc.id}>
                    {doc.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: "Total Documents",
            value: stats?.totalDocuments ?? documents.length,
            icon: FileText,
            color: "text-emerald-600 dark:text-emerald-400",
            bg: "bg-emerald-500/10",
          },
          {
            label: "Total Versions",
            value: stats?.totalVersions ?? versions.length,
            icon: GitBranch,
            color: "text-amber-600 dark:text-amber-400",
            bg: "bg-amber-500/10",
          },
          {
            label: "Latest Update",
            value: stats?.latestUpdate
              ? new Date(stats.latestUpdate).toLocaleDateString()
              : "N/A",
            icon: Calendar,
            color: "text-blue-600 dark:text-blue-400",
            bg: "bg-blue-500/10",
          },
          {
            label: "Active Edits",
            value: stats?.activeEdits ?? 0,
            icon: Activity,
            color: "text-purple-600 dark:text-purple-400",
            bg: "bg-purple-500/10",
          },
        ].map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ delay: i * 0.08, duration: 0.3 }}
          >
            <Card className="glass-card card-hover">
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-xl ${stat.bg}`}
                  >
                    <stat.icon className={`h-5 w-5 ${stat.color}`} />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">{stat.label}</p>
                    <p className="text-lg font-bold">{stat.value}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Empty state when no document selected */}
      {!selectedDocId && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <Card className="glass-card card-glow">
            <CardContent className="py-16 text-center">
              <motion.div
                initial={{ scale: 0.8 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", stiffness: 200 }}
              >
                <GitBranch className="h-16 w-16 text-muted-foreground/30 mx-auto mb-4" />
              </motion.div>
              <h3 className="text-lg font-semibold mb-2">No Document Selected</h3>
              <p className="text-muted-foreground max-w-md mx-auto">
                Select a document from the dropdown above to view its version
                history, track changes, and compare different versions.
              </p>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Versions Loading */}
      {selectedDocId && versionsLoading && (
        <div className="space-y-4">
          <SkeletonTimeline />
        </div>
      )}

      {/* Version Timeline + Comparison */}
      {selectedDocId && !versionsLoading && versions.length > 0 && (
        <div className="space-y-6">
          <div className="grid lg:grid-cols-5 gap-6">
            {/* Version Timeline - Left side (3 cols) */}
            <div className="lg:col-span-3">
              <Card className="glass-card card-hover">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="flex items-center gap-2">
                        <FileClock className="h-5 w-5 text-primary" />
                        Version Timeline
                      </CardTitle>
                      <CardDescription>
                        {versions.length} versions tracked
                      </CardDescription>
                    </div>
                    <Badge className="gradient-bg text-white">
                      v{versions[0]?.versionNumber} latest
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="relative">
                    {/* Animated timeline line */}
                    <motion.div
                      className="absolute left-5 top-0 bottom-0 w-0.5 gradient-bg"
                      initial={{ scaleY: 0 }}
                      animate={{ scaleY: 1 }}
                      transition={{ duration: 0.8, ease: "easeOut" }}
                      style={{ transformOrigin: "top" }}
                    />
                    <div className="space-y-4">
                      {versions.map((version, i) => {
                        const config = changeTypeConfig[version.changeType];
                        const isExpanded = expandedVersion === version.id;
                        const prevVersion = versions[i + 1]; // older version (list is newest-first)

                        return (
                          <motion.div
                            key={version.id}
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: i * 0.05 }}
                            className="relative flex gap-4 items-start"
                          >
                            {/* Timeline dot */}
                            <div
                              className={`flex h-10 w-10 items-center justify-center rounded-full ${config.bgColor} border-2 border-background shrink-0 z-10`}
                            >
                              <config.icon
                                className={`h-4 w-4 ${config.textColor}`}
                              />
                            </div>

                            {/* Version entry */}
                            <div className="flex-1 pb-3">
                              <div
                                className="cursor-pointer group"
                                onClick={() => toggleExpand(version.id)}
                              >
                                <div className="flex items-center gap-2 mb-1 flex-wrap">
                                  <Badge
                                    variant="secondary"
                                    className={`text-xs ${config.bgColor} ${config.textColor} border-0`}
                                  >
                                    v{version.versionNumber}
                                  </Badge>
                                  <Badge
                                    variant="outline"
                                    className={`text-xs ${config.borderColor} ${config.textColor}`}
                                  >
                                    {version.changeType}
                                  </Badge>
                                  <span className="text-xs text-muted-foreground">
                                    {new Date(
                                      version.timestamp
                                    ).toLocaleString()}
                                  </span>
                                  <ChevronDown
                                    className={`h-3 w-3 text-muted-foreground transition-transform ${
                                      isExpanded ? "rotate-180" : ""
                                    }`}
                                  />
                                </div>
                                <p className="text-sm font-medium group-hover:text-primary transition-colors">
                                  {version.changeSummary}
                                </p>
                                <p className="text-xs text-muted-foreground mt-0.5">
                                  by {version.author}
                                </p>
                              </div>

                              {/* Expanded content */}
                              <AnimatePresence>
                                {isExpanded && (
                                  <motion.div
                                    initial={{ height: 0, opacity: 0 }}
                                    animate={{ height: "auto", opacity: 1 }}
                                    exit={{ height: 0, opacity: 0 }}
                                    transition={{ duration: 0.2 }}
                                    className="overflow-hidden"
                                  >
                                    <div className="mt-3 space-y-3">
                                      {/* Version content preview */}
                                      <div className="p-3 rounded-lg bg-muted/50 border border-border/40">
                                        <p className="text-xs font-semibold text-muted-foreground mb-2">
                                          Version Content
                                        </p>
                                        <ScrollArea className="max-h-40">
                                          <p className="text-sm whitespace-pre-wrap">
                                            {version.content}
                                          </p>
                                        </ScrollArea>
                                      </div>

                                      {/* Diff summary */}
                                      {version.diff.length > 0 && (
                                        <div className="p-3 rounded-lg border border-border/40">
                                          <p className="text-xs font-semibold text-muted-foreground mb-2">
                                            Changes from previous version
                                          </p>
                                          <div className="space-y-1 max-h-32 overflow-y-auto scrollbar-thin">
                                            {version.diff.map((line, li) => (
                                              <div
                                                key={li}
                                                className={`text-xs font-mono px-2 py-0.5 rounded ${
                                                  line.type === "added"
                                                    ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                                                    : line.type === "removed"
                                                    ? "bg-red-500/10 text-red-600 dark:text-red-400 line-through"
                                                    : "text-muted-foreground"
                                                }`}
                                              >
                                                {line.type === "added"
                                                  ? "+ "
                                                  : line.type === "removed"
                                                  ? "- "
                                                  : "  "}
                                                {line.content}
                                              </div>
                                            ))}
                                          </div>
                                        </div>
                                      )}

                                      {/* Compare button */}
                                      {prevVersion && (
                                        <Button
                                          size="sm"
                                          variant="outline"
                                          onClick={() =>
                                            startCompare(
                                              prevVersion.versionNumber,
                                              version.versionNumber
                                            )
                                          }
                                          className="gap-1.5"
                                        >
                                          <ArrowLeftRight className="h-3.5 w-3.5" />
                                          View Diff with v
                                          {prevVersion.versionNumber}
                                        </Button>
                                      )}
                                    </div>
                                  </motion.div>
                                )}
                              </AnimatePresence>
                            </div>
                          </motion.div>
                        );
                      })}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Version Stats & Quick Compare - Right side (2 cols) */}
            <div className="lg:col-span-2 space-y-6">
              {/* Version Stats Card */}
              <Card className="glass-card card-hover">
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <Activity className="h-4 w-4 text-primary" />
                    Version Stats
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Change type breakdown */}
                  {(
                    Object.keys(changeTypeConfig) as ChangeType[]
                  ).map((type) => {
                    const count = versions.filter(
                      (v) => v.changeType === type
                    ).length;
                    const config = changeTypeConfig[type];
                    const maxCount = Math.max(
                      ...Object.values(
                        versions.reduce(
                          (acc, v) => {
                            acc[v.changeType] = (acc[v.changeType] || 0) + 1;
                            return acc;
                          },
                          {} as Record<string, number>
                        )
                      ),
                      1
                    );
                    const pct = (count / maxCount) * 100;

                    return (
                      <div key={type} className="space-y-1">
                        <div className="flex items-center justify-between text-sm">
                          <div className="flex items-center gap-2">
                            <config.icon
                              className={`h-3.5 w-3.5 ${config.textColor}`}
                            />
                            <span className="text-muted-foreground">
                              {type}
                            </span>
                          </div>
                          <span className="font-semibold">{count}</span>
                        </div>
                        <div className="h-2 rounded-full bg-muted overflow-hidden">
                          <motion.div
                            className={`h-full rounded-full ${config.dotColor}`}
                            initial={{ width: 0 }}
                            animate={{ width: `${pct}%` }}
                            transition={{ duration: 0.6, delay: 0.2 }}
                          />
                        </div>
                      </div>
                    );
                  })}

                  <Separator className="my-2" />

                  {/* Contributors */}
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground mb-2">
                      Contributors
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {Array.from(
                        new Set(versions.map((v) => v.author))
                      ).map((author) => (
                        <Badge
                          key={author}
                          variant="secondary"
                          className="text-xs gap-1"
                        >
                          <Users className="h-3 w-3" />
                          {author}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Quick Compare Card */}
              <Card className="glass-card card-hover">
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <ArrowLeftRight className="h-4 w-4 text-primary" />
                    Quick Compare
                  </CardTitle>
                  <CardDescription>
                    Compare any two versions side-by-side
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-muted-foreground">
                      From Version
                    </label>
                    <Select
                      value={compareFrom?.toString() ?? ""}
                      onValueChange={(v) => setCompareFrom(Number(v))}
                    >
                      <SelectTrigger className="glass-input">
                        <SelectValue placeholder="Select version" />
                      </SelectTrigger>
                      <SelectContent>
                        {versions.map((v) => (
                          <SelectItem
                            key={v.id}
                            value={v.versionNumber.toString()}
                          >
                            v{v.versionNumber} - {v.changeType}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-muted-foreground">
                      To Version
                    </label>
                    <Select
                      value={compareTo?.toString() ?? ""}
                      onValueChange={(v) => setCompareTo(Number(v))}
                    >
                      <SelectTrigger className="glass-input">
                        <SelectValue placeholder="Select version" />
                      </SelectTrigger>
                      <SelectContent>
                        {versions.map((v) => (
                          <SelectItem
                            key={v.id}
                            value={v.versionNumber.toString()}
                          >
                            v{v.versionNumber} - {v.changeType}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <Button
                    className="w-full gradient-bg text-white"
                    disabled={
                      compareFrom === null ||
                      compareTo === null ||
                      compareFrom === compareTo
                    }
                    onClick={() => {
                      if (compareFrom !== null && compareTo !== null) {
                        setComparing(true);
                        setCurrentDiffIndex(0);
                      }
                    }}
                  >
                    <ArrowLeftRight className="h-4 w-4 mr-2" />
                    Compare Versions
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Comparison Panel */}
          <AnimatePresence>
            {comparing && comparisonData && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.3 }}
              >
                <Card className="glass-card card-glow border-primary/20">
                  <CardHeader>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <CardTitle className="flex items-center gap-2">
                          <Sparkles className="h-5 w-5 text-primary" />
                          Version Comparison
                        </CardTitle>
                        <CardDescription>
                          Comparing v{compareFrom} → v{compareTo}
                        </CardDescription>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => navigateDiff("prev")}
                          disabled={
                            comparisonData.changeIndices.length === 0
                          }
                        >
                          <ChevronLeft className="h-4 w-4 mr-1" />
                          Previous Change
                        </Button>
                        <span className="text-xs text-muted-foreground min-w-[60px] text-center">
                          {comparisonData.changeIndices.length > 0
                            ? `${currentDiffIndex + 1} / ${comparisonData.changeIndices.length}`
                            : "No changes"}
                        </span>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => navigateDiff("next")}
                          disabled={
                            comparisonData.changeIndices.length === 0
                          }
                        >
                          Next Change
                          <ChevronRight className="h-4 w-4 ml-1" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setComparing(false);
                            setCompareFrom(null);
                            setCompareTo(null);
                          }}
                        >
                          Close
                        </Button>
                      </div>
                    </div>

                    {/* Legend */}
                    <div className="flex items-center gap-4 pt-2">
                      <div className="flex items-center gap-1.5">
                        <div className="h-3 w-3 rounded bg-emerald-500/20 border border-emerald-500/40" />
                        <span className="text-xs text-muted-foreground">
                          Added
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <div className="h-3 w-3 rounded bg-red-500/20 border border-red-500/40" />
                        <span className="text-xs text-muted-foreground">
                          Removed
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <div className="h-3 w-3 rounded bg-muted" />
                        <span className="text-xs text-muted-foreground">
                          Unchanged
                        </span>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    {/* Side-by-side diff */}
                    <div className="grid md:grid-cols-2 gap-4">
                      {/* Left panel - Previous version */}
                      <div className="rounded-xl border border-border/40 overflow-hidden">
                        <div className="bg-muted/50 px-4 py-2 border-b border-border/40">
                          <p className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
                            <Minus className="h-3 w-3 text-red-500" />
                            Version v{compareFrom}
                          </p>
                        </div>
                        <ScrollArea className="max-h-96">
                          <div className="p-2 font-mono text-xs">
                            {comparisonData.allDiffs
                              .filter(
                                (d) => d.type === "removed" || d.type === "unchanged"
                              )
                              .map((line, li) => (
                                <div
                                  key={li}
                                  className={`px-2 py-0.5 rounded ${
                                    line.type === "removed"
                                      ? "bg-red-500/10 text-red-600 dark:text-red-400"
                                      : "text-muted-foreground"
                                  }`}
                                >
                                  <span className="inline-block w-8 text-right mr-2 opacity-40">
                                    {line.lineNumber}
                                  </span>
                                  {line.type === "removed" ? "- " : "  "}
                                  {line.content}
                                </div>
                              ))}
                          </div>
                        </ScrollArea>
                      </div>

                      {/* Right panel - Current version */}
                      <div className="rounded-xl border border-border/40 overflow-hidden">
                        <div className="bg-muted/50 px-4 py-2 border-b border-border/40">
                          <p className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
                            <Plus className="h-3 w-3 text-emerald-500" />
                            Version v{compareTo}
                          </p>
                        </div>
                        <ScrollArea className="max-h-96">
                          <div className="p-2 font-mono text-xs">
                            {comparisonData.allDiffs
                              .filter(
                                (d) => d.type === "added" || d.type === "unchanged"
                              )
                              .map((line, li) => (
                                <div
                                  key={li}
                                  className={`px-2 py-0.5 rounded ${
                                    line.type === "added"
                                      ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                                      : "text-muted-foreground"
                                  }`}
                                >
                                  <span className="inline-block w-8 text-right mr-2 opacity-40">
                                    {line.lineNumber}
                                  </span>
                                  {line.type === "added" ? "+ " : "  "}
                                  {line.content}
                                </div>
                              ))}
                          </div>
                        </ScrollArea>
                      </div>
                    </div>

                    {/* Unified diff view below */}
                    <div className="mt-4">
                      <Separator className="mb-4" />
                      <p className="text-xs font-semibold text-muted-foreground mb-2">
                        Unified Diff View
                      </p>
                      <div className="rounded-xl border border-border/40 overflow-hidden">
                        <ScrollArea className="max-h-64">
                          <div className="p-2 font-mono text-xs">
                            {comparisonData.allDiffs.map((line, li) => {
                              const isChangeLine =
                                comparisonData.changeIndices.includes(li);
                              const isCurrentChange =
                                comparisonData.changeIndices[
                                  currentDiffIndex
                                ] === li;

                              return (
                                <motion.div
                                  key={li}
                                  id={`diff-line-${li}`}
                                  className={`px-2 py-0.5 rounded ${
                                    line.type === "added"
                                      ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                                      : line.type === "removed"
                                      ? "bg-red-500/10 text-red-600 dark:text-red-400"
                                      : "text-muted-foreground"
                                  } ${isCurrentChange ? "ring-1 ring-primary" : ""}`}
                                  animate={
                                    isCurrentChange
                                      ? { backgroundColor: "rgba(139,69,19,0.08)" }
                                      : {}
                                  }
                                >
                                  <span className="inline-block w-8 text-right mr-2 opacity-40">
                                    {line.lineNumber}
                                  </span>
                                  {line.type === "added"
                                    ? "+ "
                                    : line.type === "removed"
                                    ? "- "
                                    : "  "}
                                  {line.content}
                                </motion.div>
                              );
                            })}
                          </div>
                        </ScrollArea>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* No versions found for selected doc */}
      {selectedDocId && !versionsLoading && versions.length === 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <Card className="glass-card card-hover">
            <CardContent className="py-16 text-center">
              <FileClock className="h-12 w-12 text-muted-foreground/40 mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">
                No Version History
              </h3>
              <p className="text-muted-foreground max-w-md mx-auto">
                This document does not have version history yet. Version
                entries will appear here as the document is modified.
              </p>
            </CardContent>
          </Card>
        </motion.div>
      )}
    </div>
  );
}
