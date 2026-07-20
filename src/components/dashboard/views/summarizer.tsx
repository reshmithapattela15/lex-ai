"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  FileSearch,
  Copy,
  Download,
  CheckCircle2,
  AlertCircle,
  Loader2,
  FileText,
  Calendar,
  Users,
  ListChecks,
  Sparkles,
  FileDown,
  RotateCcw,
  Clock,
  ScanText,
  CheckCheck,
  ChevronRight,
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
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toast } from "sonner";

// ---------- Types ----------
type SummaryType = "executive" | "detailed" | "keypoints";

interface DocumentItem {
  id: string;
  title: string;
  docType?: string | null;
  status?: string | null;
  createdAt?: string;
}

interface KeyClause {
  title: string;
  text: string;
  importance: "high" | "medium" | "low";
}

interface ActionItem {
  description: string;
  assignee?: string;
  dueDate?: string;
  completed: boolean;
}

interface KeyDate {
  date: string;
  description: string;
  type: "effective" | "expiry" | "payment" | "termination" | "notice" | "other";
}

interface Entity {
  name: string;
  role: string;
}

interface SummarizerResult {
  summary: string;
  keyClauses: KeyClause[];
  actionItems: ActionItem[];
  keyDates: KeyDate[];
  entities: Entity[];
}

interface ResultMeta {
  documentId: string;
  documentTitle: string;
  summaryType: SummaryType;
  summaryTypeLabel: string;
  processingTimeMs: number;
}

interface SummarizerStats {
  totalSummaries: number;
  avgProcessingTimeMs: number;
  totalKeyClauses: number;
  totalActionItems: number;
}

interface SummaryHistoryItem {
  id: string;
  documentId: string;
  documentTitle: string;
  summaryType: SummaryType;
  summaryTypeLabel: string;
  processingTimeMs: number;
  keyClausesCount: number;
  actionItemsCount: number;
  keyDatesCount: number;
  entitiesCount: number;
  createdAt: string;
}

const SUMMARY_TYPE_OPTIONS: {
  id: SummaryType;
  label: string;
  description: string;
  icon: typeof FileText;
}[] = [
  {
    id: "executive",
    label: "Executive Summary",
    description: "1-2 paragraph high-level overview",
    icon: FileText,
  },
  {
    id: "detailed",
    label: "Detailed Summary",
    description: "Comprehensive summary with sections",
    icon: ScanText,
  },
  {
    id: "keypoints",
    label: "Key Points Only",
    description: "Bullet points only",
    icon: ListChecks,
  },
];

const IMPORTANCE_BADGE: Record<
  KeyClause["importance"],
  { label: string; className: string; dot: string }
> = {
  high: {
    label: "High",
    className:
      "bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300 border-red-200/60 dark:border-red-800/40",
    dot: "bg-red-500",
  },
  medium: {
    label: "Medium",
    className:
      "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300 border-amber-200/60 dark:border-amber-800/40",
    dot: "bg-amber-500",
  },
  low: {
    label: "Low",
    className:
      "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300 border-emerald-200/60 dark:border-emerald-800/40",
    dot: "bg-emerald-500",
  },
};

const DATE_TYPE_META: Record<
  KeyDate["type"],
  { label: string; className: string; icon: typeof Calendar }
> = {
  effective: {
    label: "Effective",
    className:
      "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300",
    icon: CheckCircle2,
  },
  expiry: {
    label: "Expiry",
    className:
      "bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300",
    icon: AlertCircle,
  },
  payment: {
    label: "Payment",
    className:
      "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300",
    icon: Calendar,
  },
  termination: {
    label: "Termination",
    className:
      "bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300",
    icon: AlertCircle,
  },
  notice: {
    label: "Notice",
    className:
      "bg-orange-100 text-orange-800 dark:bg-orange-900/40 dark:text-orange-300",
    icon: Clock,
  },
  other: {
    label: "Other",
    className:
      "bg-stone-100 text-stone-800 dark:bg-stone-800/40 dark:text-stone-300",
    icon: Calendar,
  },
};

const formatTimeAgo = (date: string | number | Date) => {
  const d = typeof date === "string" || typeof date === "number" ? new Date(date) : date;
  const diff = Date.now() - d.getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return d.toLocaleDateString();
};

const formatDuration = (ms: number) => {
  if (ms < 1000) return `${ms}ms`;
  const seconds = ms / 1000;
  if (seconds < 60) return `${seconds.toFixed(1)}s`;
  const minutes = Math.floor(seconds / 60);
  const remSeconds = Math.round(seconds % 60);
  return `${minutes}m ${remSeconds}s`;
};

export function SummarizerView() {
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [documentsLoading, setDocumentsLoading] = useState(true);
  const [selectedDocumentId, setSelectedDocumentId] = useState<string>("");
  const [summaryType, setSummaryType] = useState<SummaryType>("executive");

  const [result, setResult] = useState<SummarizerResult | null>(null);
  const [resultMeta, setResultMeta] = useState<ResultMeta | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const progressTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const [stats, setStats] = useState<SummarizerStats>({
    totalSummaries: 0,
    avgProcessingTimeMs: 0,
    totalKeyClauses: 0,
    totalActionItems: 0,
  });
  const [recentSummaries, setRecentSummaries] = useState<SummaryHistoryItem[]>([]);
  const [activeTab, setActiveTab] = useState<string>("summary");
  const [copied, setCopied] = useState(false);

  // ---------- Load documents ----------
  useEffect(() => {
    const loadDocuments = async () => {
      setDocumentsLoading(true);
      try {
        const res = await fetch("/api/documents/list");
        const data = await res.json();
        const docs: DocumentItem[] = (data.documents || []).filter(
          (d: DocumentItem) => d && d.id
        );
        setDocuments(docs);
        if (docs.length > 0 && !selectedDocumentId) {
          setSelectedDocumentId(docs[0].id);
        }
      } catch {
        toast.error("Failed to load documents");
      } finally {
        setDocumentsLoading(false);
      }
    };
    loadDocuments();
  }, []);

  // ---------- Load stats + recent summaries ----------
  const loadStats = useCallback(async () => {
    try {
      const res = await fetch("/api/summarizer");
      const data = await res.json();
      if (data.stats) setStats(data.stats);
      if (data.summaries) setRecentSummaries(data.summaries);
    } catch {
      // silently fail
    }
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  // ---------- Cleanup progress timer ----------
  useEffect(() => {
    return () => {
      if (progressTimerRef.current) clearInterval(progressTimerRef.current);
    };
  }, []);

  // ---------- Generate summary ----------
  const handleGenerate = async () => {
    if (!selectedDocumentId) {
      toast.error("Please select a document first");
      return;
    }
    setLoading(true);
    setError(null);
    setResult(null);
    setResultMeta(null);
    setProgress(0);
    setActiveTab("summary");

    // Simulated progress bar to provide visual feedback during long AI calls
    if (progressTimerRef.current) clearInterval(progressTimerRef.current);
    progressTimerRef.current = setInterval(() => {
      setProgress((prev) => {
        // Slow easing curve that caps at 92% until we get the real result
        if (prev >= 92) return prev;
        const next = prev + (prev < 30 ? 4 : prev < 60 ? 2 : 1);
        return Math.min(next, 92);
      });
    }, 350);

    try {
      const res = await fetch("/api/summarizer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          documentId: selectedDocumentId,
          summaryType,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to generate summary");

      setResult(data.result);
      setResultMeta(data.meta);
      setProgress(100);
      toast.success("Summary generated successfully");
      // Refresh stats + recent summaries
      loadStats();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to generate summary. Please try again."
      );
      toast.error(
        err instanceof Error
          ? err.message
          : "Failed to generate summary. Please try again."
      );
    } finally {
      if (progressTimerRef.current) clearInterval(progressTimerRef.current);
      setLoading(false);
      // Clear the progress bar after a short delay
      setTimeout(() => setProgress(0), 800);
    }
  };

  // ---------- Export helpers ----------
  const buildExportPayload = () => {
    if (!result || !resultMeta) return null;
    return {
      meta: resultMeta,
      result,
    };
  };

  const handleCopySummary = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.summary);
      setCopied(true);
      toast.success("Summary copied to clipboard");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Failed to copy to clipboard");
    }
  };

  const handleCopyAll = async () => {
    if (!result) return;
    const payload = buildExportPayload();
    if (!payload) return;
    try {
      await navigator.clipboard.writeText(JSON.stringify(payload, null, 2));
      setCopied(true);
      toast.success("Full result copied as JSON");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Failed to copy");
    }
  };

  const handleDownloadTxt = () => {
    if (!result || !resultMeta) return;
    const lines: string[] = [];
    lines.push(`LexAI Document Summary`);
    lines.push(`========================`);
    lines.push(`Document: ${resultMeta.documentTitle}`);
    lines.push(`Summary Type: ${resultMeta.summaryTypeLabel}`);
    lines.push(`Generated: ${new Date().toLocaleString()}`);
    lines.push(`Processing Time: ${formatDuration(resultMeta.processingTimeMs)}`);
    lines.push("");
    lines.push(`SUMMARY`);
    lines.push(`-------`);
    lines.push(result.summary);
    lines.push("");

    if (result.keyClauses.length > 0) {
      lines.push(`KEY CLAUSES`);
      lines.push(`-----------`);
      result.keyClauses.forEach((c, i) => {
        lines.push(`${i + 1}. [${c.importance.toUpperCase()}] ${c.title}`);
        lines.push(`   ${c.text}`);
        lines.push("");
      });
    }

    if (result.actionItems.length > 0) {
      lines.push(`ACTION ITEMS`);
      lines.push(`------------`);
      result.actionItems.forEach((a, i) => {
        const status = a.completed ? "[x]" : "[ ]";
        lines.push(`${i + 1}. ${status} ${a.description}`);
        if (a.assignee) lines.push(`   Assignee: ${a.assignee}`);
        if (a.dueDate) lines.push(`   Due: ${a.dueDate}`);
        lines.push("");
      });
    }

    if (result.keyDates.length > 0) {
      lines.push(`KEY DATES`);
      lines.push(`---------`);
      result.keyDates.forEach((d) => {
        lines.push(`- ${d.date} [${d.type}] — ${d.description}`);
      });
      lines.push("");
    }

    if (result.entities.length > 0) {
      lines.push(`ENTITIES`);
      lines.push(`--------`);
      result.entities.forEach((e) => {
        lines.push(`- ${e.name} — ${e.role}`);
      });
      lines.push("");
    }

    const blob = new Blob([lines.join("\n")], { type: "text/plain" });
    triggerDownload(blob, `lexai-summary-${resultMeta.documentId.slice(0, 8)}.txt`);
    toast.success("Downloaded as TXT");
  };

  const handleDownloadJson = () => {
    const payload = buildExportPayload();
    if (!payload) return;
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    triggerDownload(
      blob,
      `lexai-summary-${payload.meta.documentId.slice(0, 8)}.json`
    );
    toast.success("Downloaded as JSON");
  };

  const triggerDownload = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const selectedDocument = documents.find((d) => d.id === selectedDocumentId);

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="space-y-2">
        <div className="flex items-center gap-3">
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.4 }}
            className="h-11 w-11 rounded-2xl gradient-bg flex items-center justify-center shadow-lg shrink-0"
          >
            <FileSearch className="h-6 w-6 text-white" />
          </motion.div>
          <div className="space-y-1">
            <h1 className="text-2xl lg:text-3xl font-bold tracking-tight">
              <span className="text-gradient-animated">AI Document Summarizer</span>
            </h1>
            <p className="text-muted-foreground text-sm lg:text-base">
              Get instant summaries, key clauses, action items, and critical dates from your documents
            </p>
          </div>
        </div>
      </div>

      {/* Quick Stats Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4">
        <QuickStatCard
          icon={<FileText className="h-5 w-5" />}
          label="Documents Summarized"
          value={stats.totalSummaries.toString()}
          accent="amber"
        />
        <QuickStatCard
          icon={<Clock className="h-5 w-5" />}
          label="Avg Processing Time"
          value={formatDuration(stats.avgProcessingTimeMs)}
          accent="emerald"
        />
        <QuickStatCard
          icon={<ListChecks className="h-5 w-5" />}
          label="Key Clauses Extracted"
          value={stats.totalKeyClauses.toString()}
          accent="orange"
        />
        <QuickStatCard
          icon={<CheckCheck className="h-5 w-5" />}
          label="Action Items Found"
          value={stats.totalActionItems.toString()}
          accent="rose"
        />
      </div>

      {/* Document + Summary Type Selection */}
      <Card className="glass-card">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            Configure Summary
          </CardTitle>
          <CardDescription>
            Pick a document and the type of summary you want to generate
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          {/* Document Selector */}
          <div className="space-y-2">
            <label className="text-sm font-medium flex items-center gap-1.5">
              <FileText className="h-4 w-4 text-muted-foreground" />
              Select Document
            </label>
            <Select
              value={selectedDocumentId}
              onValueChange={setSelectedDocumentId}
              disabled={documentsLoading || documents.length === 0}
            >
              <SelectTrigger className="w-full h-11 glass-input">
                <SelectValue
                  placeholder={
                    documentsLoading
                      ? "Loading documents..."
                      : documents.length === 0
                      ? "No documents available"
                      : "Choose a document..."
                  }
                />
              </SelectTrigger>
              <SelectContent className="max-h-80">
                {documents.map((doc) => (
                  <SelectItem key={doc.id} value={doc.id}>
                    <div className="flex items-center gap-2 min-w-0">
                      <FileText className="h-4 w-4 text-amber-500 shrink-0" />
                      <span className="truncate flex-1">{doc.title}</span>
                      {doc.docType && (
                        <Badge variant="secondary" className="text-xs ml-1">
                          {doc.docType}
                        </Badge>
                      )}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {selectedDocument && (
              <p className="text-xs text-muted-foreground">
                {selectedDocument.docType || "Document"} ·{" "}
                {selectedDocument.createdAt
                  ? `Uploaded ${formatTimeAgo(selectedDocument.createdAt)}`
                  : "Ready"}
              </p>
            )}
          </div>

          {/* Summary Type Selector */}
          <div className="space-y-2">
            <label className="text-sm font-medium flex items-center gap-1.5">
              <ScanText className="h-4 w-4 text-muted-foreground" />
              Summary Type
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {SUMMARY_TYPE_OPTIONS.map((opt) => {
                const isActive = summaryType === opt.id;
                return (
                  <motion.button
                    key={opt.id}
                    type="button"
                    whileHover={{ y: -2 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setSummaryType(opt.id)}
                    className={`relative text-left p-4 rounded-xl border transition-all ${
                      isActive
                        ? "border-primary bg-primary/5 shadow-md"
                        : "border-border/60 bg-background hover:border-primary/40 hover:bg-accent/30"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className={`h-9 w-9 rounded-lg flex items-center justify-center shrink-0 ${
                          isActive
                            ? "gradient-bg text-white"
                            : "bg-muted text-muted-foreground"
                        }`}
                      >
                        <opt.icon className="h-4 w-4" />
                      </div>
                      <div className="space-y-1 min-w-0">
                        <p
                          className={`text-sm font-semibold ${
                            isActive ? "text-primary" : "text-foreground"
                          }`}
                        >
                          {opt.label}
                        </p>
                        <p className="text-xs text-muted-foreground leading-snug">
                          {opt.description}
                        </p>
                      </div>
                    </div>
                    {isActive && (
                      <motion.div
                        layoutId="summary-type-active"
                        className="absolute -top-1 -right-1 h-5 w-5 rounded-full gradient-bg flex items-center justify-center shadow"
                      >
                        <CheckCircle2 className="h-3 w-3 text-white" />
                      </motion.div>
                    )}
                  </motion.button>
                );
              })}
            </div>
          </div>

          {/* Generate button */}
          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between pt-2">
            <p className="text-xs text-muted-foreground">
              {selectedDocument
                ? `Ready to summarize "${selectedDocument.title}"`
                : "Select a document to begin"}
            </p>
            <Button
              onClick={handleGenerate}
              disabled={loading || !selectedDocumentId}
              className="h-11 gradient-bg text-white px-6 font-medium shadow-md"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Generating...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4 mr-2" />
                  Generate Summary
                </>
              )}
            </Button>
          </div>

          {/* Progress bar */}
          <AnimatePresence>
            {loading && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="space-y-2 overflow-hidden"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground flex items-center gap-1.5">
                    <Loader2 className="h-3 w-3 animate-spin" />
                    AI is analyzing your document...
                  </span>
                  <span className="font-mono font-medium text-primary">
                    {progress}%
                  </span>
                </div>
                <div className="h-2 rounded-full bg-muted overflow-hidden">
                  <motion.div
                    className="h-full gradient-bg rounded-full"
                    style={{ width: `${progress}%` }}
                    transition={{ ease: "easeOut", duration: 0.3 }}
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </CardContent>
      </Card>

      {/* Error State */}
      <AnimatePresence>
        {error && !loading && (
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
          >
            <Card className="border-red-200 dark:border-red-900/40 bg-red-50/50 dark:bg-red-950/20">
              <CardContent className="p-6">
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                  <div className="h-11 w-11 rounded-xl bg-red-100 dark:bg-red-900/40 flex items-center justify-center shrink-0">
                    <AlertCircle className="h-6 w-6 text-red-600 dark:text-red-400" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-base font-semibold text-red-900 dark:text-red-200">
                      Failed to Generate Summary
                    </h3>
                    <p className="text-sm text-red-700 dark:text-red-300 mt-1">
                      {error}
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    onClick={handleGenerate}
                    className="border-red-300 dark:border-red-800 text-red-700 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-900/30"
                  >
                    <RotateCcw className="h-4 w-4 mr-2" />
                    Retry
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Loading Skeleton */}
      <AnimatePresence>
        {loading && !result && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <Card className="glass-card">
              <CardHeader>
                <div className="space-y-2">
                  <div className="h-5 w-40 skeleton-loading rounded" />
                  <div className="h-3 w-64 skeleton-loading rounded" />
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <div className="h-3 w-full skeleton-loading rounded" />
                  <div className="h-3 w-11/12 skeleton-loading rounded" />
                  <div className="h-3 w-9/12 skeleton-loading rounded" />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="h-24 w-full skeleton-loading rounded-lg" />
                  <div className="h-24 w-full skeleton-loading rounded-lg" />
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Results Section */}
      <AnimatePresence>
        {result && resultMeta && !loading && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            className="animate-scale-in"
          >
            <Card className="card-hover card-glow overflow-hidden">
              <CardHeader className="pb-3">
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <CardTitle className="text-xl flex items-center gap-2">
                      <FileSearch className="h-5 w-5 text-primary" />
                      <span className="truncate">{resultMeta.documentTitle}</span>
                    </CardTitle>
                    <CardDescription className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span className="inline-flex items-center gap-1">
                        <Badge variant="secondary" className="text-xs">
                          {resultMeta.summaryTypeLabel}
                        </Badge>
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {formatDuration(resultMeta.processingTimeMs)}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <ListChecks className="h-3 w-3" />
                        {result.keyClauses.length} clauses
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <CheckCheck className="h-3 w-3" />
                        {result.actionItems.length} actions
                      </span>
                    </CardDescription>
                  </div>
                  {/* Export buttons */}
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={handleCopySummary}
                      className="h-8"
                    >
                      {copied ? (
                        <CheckCircle2 className="h-3.5 w-3.5 mr-1 text-emerald-500" />
                      ) : (
                        <Copy className="h-3.5 w-3.5 mr-1" />
                      )}
                      <span className="text-xs">{copied ? "Copied" : "Copy"}</span>
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={handleDownloadTxt}
                      className="h-8"
                    >
                      <FileDown className="h-3.5 w-3.5 mr-1" />
                      <span className="text-xs">TXT</span>
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={handleDownloadJson}
                      className="h-8"
                    >
                      <Download className="h-3.5 w-3.5 mr-1" />
                      <span className="text-xs">JSON</span>
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <Tabs value={activeTab} onValueChange={setActiveTab}>
                  <ScrollArea className="w-full">
                    <TabsList className="h-auto flex w-max min-w-full">
                      <TabsTrigger value="summary" className="gap-1.5">
                        <FileText className="h-3.5 w-3.5" />
                        Summary
                      </TabsTrigger>
                      <TabsTrigger value="clauses" className="gap-1.5">
                        <ListChecks className="h-3.5 w-3.5" />
                        Key Clauses
                        {result.keyClauses.length > 0 && (
                          <Badge variant="secondary" className="text-[10px] h-4 px-1">
                            {result.keyClauses.length}
                          </Badge>
                        )}
                      </TabsTrigger>
                      <TabsTrigger value="actions" className="gap-1.5">
                        <CheckCheck className="h-3.5 w-3.5" />
                        Action Items
                        {result.actionItems.length > 0 && (
                          <Badge variant="secondary" className="text-[10px] h-4 px-1">
                            {result.actionItems.length}
                          </Badge>
                        )}
                      </TabsTrigger>
                      <TabsTrigger value="dates" className="gap-1.5">
                        <Calendar className="h-3.5 w-3.5" />
                        Key Dates
                        {result.keyDates.length > 0 && (
                          <Badge variant="secondary" className="text-[10px] h-4 px-1">
                            {result.keyDates.length}
                          </Badge>
                        )}
                      </TabsTrigger>
                      <TabsTrigger value="entities" className="gap-1.5">
                        <Users className="h-3.5 w-3.5" />
                        Entities
                        {result.entities.length > 0 && (
                          <Badge variant="secondary" className="text-[10px] h-4 px-1">
                            {result.entities.length}
                          </Badge>
                        )}
                      </TabsTrigger>
                    </TabsList>
                  </ScrollArea>

                  {/* Summary Tab */}
                  <TabsContent value="summary" className="mt-4">
                    <SummaryTab result={result} onCopy={handleCopySummary} onCopyAll={handleCopyAll} copied={copied} />
                  </TabsContent>

                  {/* Key Clauses Tab */}
                  <TabsContent value="clauses" className="mt-4">
                    <KeyClausesTab clauses={result.keyClauses} />
                  </TabsContent>

                  {/* Action Items Tab */}
                  <TabsContent value="actions" className="mt-4">
                    <ActionItemsTab items={result.actionItems} />
                  </TabsContent>

                  {/* Key Dates Tab */}
                  <TabsContent value="dates" className="mt-4">
                    <KeyDatesTab dates={result.keyDates} />
                  </TabsContent>

                  {/* Entities Tab */}
                  <TabsContent value="entities" className="mt-4">
                    <EntitiesTab entities={result.entities} />
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Empty State */}
      <AnimatePresence>
        {!result && !loading && !error && (
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
          >
            <Card className="border-dashed">
              <CardContent className="py-16 text-center">
                <motion.div
                  animate={{
                    y: [0, -8, 0],
                    rotate: [0, 5, -5, 0],
                  }}
                  transition={{
                    duration: 4,
                    repeat: Infinity,
                    ease: "easeInOut",
                  }}
                  className="inline-flex mb-4"
                >
                  <div className="h-20 w-20 rounded-3xl gradient-bg flex items-center justify-center shadow-lg">
                    <FileSearch className="h-10 w-10 text-white" />
                  </div>
                </motion.div>
                <h3 className="text-lg font-semibold mb-2">
                  {documents.length === 0
                    ? "Upload a document to get started"
                    : "Ready when you are"}
                </h3>
                <p className="text-muted-foreground max-w-md mx-auto mb-6">
                  {documents.length === 0
                    ? "You haven't uploaded any documents yet. Upload one to generate AI-powered summaries, extract key clauses, action items, and critical dates."
                    : "Select a document above and choose a summary type. Our AI will analyze it and break it down into the most important information you need."}
                </p>
                {documents.length === 0 ? (
                  <Button
                    onClick={() => {
                      // Navigate to upload view via store
                      window.dispatchEvent(new CustomEvent("lexai:navigate", { detail: "upload" }));
                    }}
                    className="gradient-bg text-white"
                  >
                    <FileText className="h-4 w-4 mr-2" />
                    Upload a Document
                  </Button>
                ) : (
                  <div className="flex flex-wrap justify-center gap-3 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-muted/50">
                      <Sparkles className="h-3 w-3 text-amber-500" />
                      AI-Powered
                    </span>
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-muted/50">
                      <ListChecks className="h-3 w-3 text-emerald-500" />
                      Clause Extraction
                    </span>
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-muted/50">
                      <Calendar className="h-3 w-3 text-orange-500" />
                      Date Detection
                    </span>
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-muted/50">
                      <Users className="h-3 w-3 text-rose-500" />
                      Entity Recognition
                    </span>
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Recent Summaries */}
      {recentSummaries.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Clock className="h-4 w-4 text-primary" />
              Recent Summaries
            </CardTitle>
            <CardDescription>
              Your last {recentSummaries.length} AI-generated summaries
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ScrollArea className="max-h-96">
              <div className="space-y-2">
                {recentSummaries.map((s, idx) => (
                  <motion.button
                    key={s.id}
                    initial={{ opacity: 0, x: -8 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: idx * 0.04 }}
                    onClick={() => {
                      if (s.documentId) {
                        setSelectedDocumentId(s.documentId);
                        setSummaryType(s.summaryType);
                        toast.info(`Loaded "${s.documentTitle}" — click Generate to re-summarize`);
                      }
                    }}
                    className="w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-all hover:bg-accent/50 group"
                  >
                    <div className="h-9 w-9 rounded-lg bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center shrink-0">
                      <FileText className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate group-hover:text-primary transition-colors">
                        {s.documentTitle}
                      </p>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
                        <span>{s.summaryTypeLabel}</span>
                        <span>·</span>
                        <span>{formatDuration(s.processingTimeMs)}</span>
                        <span>·</span>
                        <span>{formatTimeAgo(s.createdAt)}</span>
                      </div>
                    </div>
                    <div className="hidden sm:flex items-center gap-1.5 shrink-0">
                      <Badge variant="secondary" className="text-[10px]">
                        {s.keyClausesCount} clauses
                      </Badge>
                      <Badge variant="secondary" className="text-[10px]">
                        {s.actionItemsCount} actions
                      </Badge>
                    </div>
                    <ChevronRight className="h-4 w-4 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                  </motion.button>
                ))}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

// ---------- Quick Stat Card ----------
function QuickStatCard({
  icon,
  label,
  value,
  accent,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  accent: "amber" | "emerald" | "orange" | "rose";
}) {
  const accentMap: Record<typeof accent, string> = {
    amber: "bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400",
    emerald: "bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400",
    orange: "bg-orange-100 dark:bg-orange-900/30 text-orange-600 dark:text-orange-400",
    rose: "bg-rose-100 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400",
  };
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      whileHover={{ y: -2 }}
    >
      <Card className="card-hover">
        <CardContent className="p-4 flex items-center gap-3">
          <div
            className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${accentMap[accent]}`}
          >
            {icon}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs text-muted-foreground truncate">{label}</p>
            <p className="text-lg font-bold truncate">{value}</p>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

// ---------- Summary Tab ----------
function SummaryTab({
  result,
  onCopy,
  onCopyAll,
  copied,
}: {
  result: SummarizerResult;
  onCopy: () => void;
  onCopyAll: () => void;
  copied: boolean;
}) {
  // Render summary text. Supports ## headers (detailed) and - bullets (keypoints)
  const blocks = result.summary
    .split(/\n\n+/)
    .map((b) => b.trim())
    .filter(Boolean);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-border/40">
        <div className="flex items-center gap-2">
          <FileText className="h-4 w-4 text-primary" />
          <h4 className="text-sm font-semibold">Generated Summary</h4>
        </div>
        <div className="flex items-center gap-2">
          <Button size="sm" variant="ghost" onClick={onCopy} className="h-7 text-xs">
            {copied ? (
              <CheckCircle2 className="h-3.5 w-3.5 mr-1 text-emerald-500" />
            ) : (
              <Copy className="h-3.5 w-3.5 mr-1" />
            )}
            {copied ? "Copied" : "Copy Summary"}
          </Button>
          <Button size="sm" variant="ghost" onClick={onCopyAll} className="h-7 text-xs">
            <Download className="h-3.5 w-3.5 mr-1" />
            Copy JSON
          </Button>
        </div>
      </div>

      <ScrollArea className="max-h-[600px] pr-2">
        <div className="space-y-3 text-sm leading-relaxed">
          {blocks.length === 0 ? (
            <p className="text-muted-foreground italic">
              No summary content was returned.
            </p>
          ) : (
            blocks.map((block, idx) => {
              if (block.startsWith("## ")) {
                return (
                  <div key={idx} className="pt-2">
                    <h5 className="text-base font-semibold text-primary mb-1">
                      {block.replace(/^##\s+/, "")}
                    </h5>
                  </div>
                );
              }
              if (block.startsWith("# ")) {
                return (
                  <div key={idx} className="pt-2">
                    <h5 className="text-base font-bold text-primary mb-1">
                      {block.replace(/^#\s+/, "")}
                    </h5>
                  </div>
                );
              }
              const lines = block.split("\n");
              const isBulletList = lines.every((l) => l.trim().startsWith("-") || l.trim().startsWith("•"));
              if (isBulletList && lines.length > 1) {
                return (
                  <ul key={idx} className="space-y-1.5 pl-1">
                    {lines.map((line, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-primary shrink-0" />
                        <span>{line.replace(/^\s*[-•]\s*/, "")}</span>
                      </li>
                    ))}
                  </ul>
                );
              }
              return (
                <p key={idx} className="text-foreground/90">
                  {block}
                </p>
              );
            })
          )}
        </div>
      </ScrollArea>
    </div>
  );
}

// ---------- Key Clauses Tab ----------
function KeyClausesTab({ clauses }: { clauses: KeyClause[] }) {
  if (clauses.length === 0) {
    return <EmptyTabState icon={<ListChecks className="h-6 w-6" />} message="No key clauses were extracted from this document." />;
  }
  return (
    <div className="space-y-3">
      <ScrollArea className="max-h-[600px] pr-2">
        <div className="space-y-3">
          {clauses.map((clause, idx) => {
            const meta = IMPORTANCE_BADGE[clause.importance] || IMPORTANCE_BADGE.medium;
            return (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 6 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: Math.min(idx * 0.05, 0.3) }}
              >
                <Card className="card-hover">
                  <CardContent className="p-4">
                    <div className="flex items-start gap-3">
                      <div className="flex flex-col items-center gap-1 shrink-0">
                        <div className="h-7 w-7 rounded-lg gradient-bg flex items-center justify-center text-white text-xs font-bold">
                          {idx + 1}
                        </div>
                        <div className={`h-2 w-2 rounded-full ${meta.dot}`} />
                      </div>
                      <div className="flex-1 min-w-0 space-y-2">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <h5 className="text-sm font-semibold leading-snug">
                            {clause.title}
                          </h5>
                          <Badge variant="outline" className={`text-xs ${meta.className}`}>
                            {meta.label}
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground leading-relaxed">
                          {clause.text}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </div>
      </ScrollArea>
    </div>
  );
}

// ---------- Action Items Tab ----------
function ActionItemsTab({ items }: { items: ActionItem[] }) {
  const [localItems, setLocalItems] = useState<ActionItem[]>(items);

  useEffect(() => {
    setLocalItems(items);
  }, [items]);

  const toggle = (idx: number) => {
    setLocalItems((prev) =>
      prev.map((item, i) =>
        i === idx ? { ...item, completed: !item.completed } : item
      )
    );
  };

  if (items.length === 0) {
    return <EmptyTabState icon={<CheckCheck className="h-6 w-6" />} message="No action items were identified in this document." />;
  }

  const completedCount = localItems.filter((i) => i.completed).length;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>{localItems.length} action items found</span>
        <span>
          {completedCount} / {localItems.length} completed
        </span>
      </div>
      <div className="h-1.5 rounded-full bg-muted overflow-hidden">
        <div
          className="h-full gradient-bg rounded-full transition-all"
          style={{
            width: `${localItems.length > 0 ? (completedCount / localItems.length) * 100 : 0}%`,
          }}
        />
      </div>
      <ScrollArea className="max-h-[600px] pr-2">
        <div className="space-y-2">
          {localItems.map((item, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, x: -8 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ delay: Math.min(idx * 0.04, 0.3) }}
              className={`flex items-start gap-3 rounded-lg border p-3 transition-all ${
                item.completed
                  ? "border-emerald-200/60 bg-emerald-50/50 dark:bg-emerald-950/20 dark:border-emerald-900/40"
                  : "border-border/60 bg-background"
              }`}
            >
              <Checkbox
                checked={item.completed}
                onCheckedChange={() => toggle(idx)}
                className="mt-0.5"
              />
              <div className="flex-1 min-w-0 space-y-1">
                <p
                  className={`text-sm leading-snug ${
                    item.completed
                      ? "line-through text-muted-foreground"
                      : "text-foreground"
                  }`}
                >
                  {item.description}
                </p>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                  {item.assignee && (
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-3 w-3" />
                      {item.assignee}
                    </span>
                  )}
                  {item.dueDate && (
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      Due: {item.dueDate}
                    </span>
                  )}
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </ScrollArea>
    </div>
  );
}

// ---------- Key Dates Tab ----------
function KeyDatesTab({ dates }: { dates: KeyDate[] }) {
  if (dates.length === 0) {
    return <EmptyTabState icon={<Calendar className="h-6 w-6" />} message="No key dates were detected in this document." />;
  }

  return (
    <div className="space-y-3">
      <ScrollArea className="max-h-[600px] pr-2">
        <div className="relative pl-6">
          {/* Vertical timeline line */}
          <div className="absolute left-[7px] top-2 bottom-2 w-0.5 bg-gradient-to-b from-primary/60 via-primary/40 to-transparent" />
          <div className="space-y-4">
            {dates.map((d, idx) => {
              const meta = DATE_TYPE_META[d.type] || DATE_TYPE_META.other;
              const Icon = meta.icon;
              return (
                <motion.div
                  key={idx}
                  initial={{ opacity: 0, x: -8 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: Math.min(idx * 0.05, 0.4) }}
                  className="relative"
                >
                  {/* Timeline dot */}
                  <div className="absolute -left-6 top-1 h-4 w-4 rounded-full border-2 border-background gradient-bg shadow" />
                  <div className="flex flex-col sm:flex-row sm:items-start gap-2 sm:gap-4">
                    <div className="flex items-center gap-2 sm:w-44 shrink-0">
                      <div className={`h-8 w-8 rounded-lg flex items-center justify-center ${meta.className}`}>
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold font-mono">{d.date}</p>
                        <Badge variant="secondary" className={`text-[10px] mt-0.5 ${meta.className}`}>
                          {meta.label}
                        </Badge>
                      </div>
                    </div>
                    <div className="flex-1 min-w-0 pt-0.5">
                      <p className="text-sm text-foreground/90 leading-relaxed">
                        {d.description}
                      </p>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </ScrollArea>
    </div>
  );
}

// ---------- Entities Tab ----------
function EntitiesTab({ entities }: { entities: Entity[] }) {
  if (entities.length === 0) {
    return <EmptyTabState icon={<Users className="h-6 w-6" />} message="No entities (parties, companies, or people) were identified in this document." />;
  }

  return (
    <div className="space-y-3">
      <ScrollArea className="max-h-[600px] pr-2">
        <div className="rounded-lg border border-border/60 overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40">
                <TableHead className="w-12 text-center">#</TableHead>
                <TableHead className="min-w-[180px]">Name</TableHead>
                <TableHead>Role</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {entities.map((e, idx) => (
                <motion.tr
                  key={idx}
                  initial={{ opacity: 0 }}
                  whileInView={{ opacity: 1 }}
                  viewport={{ once: true }}
                  transition={{ delay: Math.min(idx * 0.03, 0.3) }}
                  className="hover:bg-muted/50 transition-colors"
                >
                  <TableCell className="text-center text-muted-foreground text-xs font-mono">
                    {idx + 1}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <div className="h-7 w-7 rounded-full gradient-bg flex items-center justify-center text-white text-xs font-bold shrink-0">
                        {e.name.charAt(0).toUpperCase()}
                      </div>
                      <span className="font-medium text-sm">{e.name}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <span className="text-sm text-muted-foreground">
                      {e.role || "—"}
                    </span>
                  </TableCell>
                </motion.tr>
              ))}
            </TableBody>
          </Table>
        </div>
      </ScrollArea>
    </div>
  );
}

// ---------- Empty Tab State ----------
function EmptyTabState({
  icon,
  message,
}: {
  icon: React.ReactNode;
  message: string;
}) {
  return (
    <div className="py-12 text-center">
      <div className="inline-flex h-12 w-12 rounded-xl bg-muted/60 items-center justify-center text-muted-foreground mb-3">
        {icon}
      </div>
      <p className="text-sm text-muted-foreground max-w-md mx-auto">{message}</p>
    </div>
  );
}
