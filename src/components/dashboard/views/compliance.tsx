"use client";

import { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ShieldCheck,
  ShieldAlert,
  Loader2,
  Sparkles,
  FileText,
  Download,
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Globe,
  Heart,
  Lock,
  Scale,
  RefreshCw,
  ListChecks,
  Lightbulb,
  TrendingUp,
  FileCheck,
  Activity,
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
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAppStore } from "@/lib/store";
import { toast } from "sonner";

interface ComplianceRequirement {
  name: string;
  status: "pass" | "fail" | "warning";
  detail: string;
}

interface ComplianceFramework {
  id: string;
  name: string;
  score: number;
  status: "compliant" | "needs_attention" | "non_compliant";
  requirements: ComplianceRequirement[];
}

interface ComplianceIssue {
  severity: "critical" | "high" | "medium" | "low";
  description: string;
  recommendation: string;
  reference: string;
}

interface ComplianceResult {
  overallScore: number;
  frameworks: ComplianceFramework[];
  issues: ComplianceIssue[];
  recommendations: string[];
}

interface FrameworkMeta {
  id: string;
  name: string;
  shortName: string;
  description: string;
  icon: typeof Globe;
  accent: string;
  ring: string;
  bg: string;
  text: string;
}

const FRAMEWORKS: FrameworkMeta[] = [
  {
    id: "gdpr",
    name: "GDPR",
    shortName: "GDPR",
    description: "General Data Protection Regulation",
    icon: Globe,
    accent: "indigo",
    ring: "ring-indigo-400/60",
    bg: "bg-indigo-500/10 dark:bg-indigo-900/20",
    text: "text-indigo-600 dark:text-indigo-300",
  },
  {
    id: "hipaa",
    name: "HIPAA",
    shortName: "HIPAA",
    description: "Health Insurance Portability and Accountability Act",
    icon: Heart,
    accent: "teal",
    ring: "ring-teal-400/60",
    bg: "bg-teal-500/10 dark:bg-teal-900/20",
    text: "text-teal-600 dark:text-teal-300",
  },
  {
    id: "soc2",
    name: "SOC 2",
    shortName: "SOC 2",
    description: "Service Organization Control 2",
    icon: ShieldCheck,
    accent: "emerald",
    ring: "ring-emerald-400/60",
    bg: "bg-emerald-500/10 dark:bg-emerald-900/20",
    text: "text-emerald-600 dark:text-emerald-300",
  },
  {
    id: "ccpa",
    name: "CCPA",
    shortName: "CCPA",
    description: "California Consumer Privacy Act",
    icon: Scale,
    accent: "amber",
    ring: "ring-amber-400/60",
    bg: "bg-amber-500/10 dark:bg-amber-900/20",
    text: "text-amber-600 dark:text-amber-300",
  },
  {
    id: "iso27001",
    name: "ISO 27001",
    shortName: "ISO 27001",
    description: "Information Security Management",
    icon: Lock,
    accent: "rose",
    ring: "ring-rose-400/60",
    bg: "bg-rose-500/10 dark:bg-rose-900/20",
    text: "text-rose-600 dark:text-rose-300",
  },
];

const statusConfig: Record<
  string,
  { label: string; color: string; dot: string }
> = {
  compliant: {
    label: "Compliant",
    color:
      "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
    dot: "bg-emerald-500",
  },
  needs_attention: {
    label: "Needs Attention",
    color:
      "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30",
    dot: "bg-amber-500",
  },
  non_compliant: {
    label: "Non-Compliant",
    color: "bg-red-500/10 text-red-700 dark:text-red-300 border-red-500/30",
    dot: "bg-red-500",
  },
};

const requirementStatusConfig: Record<
  string,
  {
    icon: typeof CheckCircle2;
    color: string;
    bg: string;
  }
> = {
  pass: {
    icon: CheckCircle2,
    color: "text-emerald-600 dark:text-emerald-400",
    bg: "bg-emerald-500/10",
  },
  fail: {
    icon: XCircle,
    color: "text-red-600 dark:text-red-400",
    bg: "bg-red-500/10",
  },
  warning: {
    icon: AlertTriangle,
    color: "text-amber-600 dark:text-amber-400",
    bg: "bg-amber-500/10",
  },
};

const severityConfig: Record<
  string,
  { label: string; color: string; icon: typeof AlertCircle }
> = {
  critical: {
    label: "Critical",
    color:
      "bg-red-900/10 text-red-800 dark:text-red-300 border-red-900/30",
    icon: XCircle,
  },
  high: {
    label: "High",
    color: "bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20",
    icon: AlertTriangle,
  },
  medium: {
    label: "Medium",
    color:
      "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
    icon: AlertCircle,
  },
  low: {
    label: "Low",
    color:
      "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
    icon: CheckCircle2,
  },
};

function getScoreColor(score: number): string {
  if (score >= 85) return "#10b981"; // emerald
  if (score >= 60) return "#d97706"; // amber
  if (score >= 40) return "#ea580c"; // orange
  return "#dc2626"; // red
}

function getScoreLabel(score: number): string {
  if (score >= 85) return "Excellent";
  if (score >= 70) return "Good";
  if (score >= 50) return "Fair";
  if (score >= 30) return "Poor";
  return "Critical";
}

export function ComplianceView() {
  const { setDashboardView } = useAppStore();
  const [documents, setDocuments] = useState<any[]>([]);
  const [selectedDoc, setSelectedDoc] = useState<string>("");
  const [selectedFrameworks, setSelectedFrameworks] = useState<string[]>([
    "gdpr",
  ]);
  const [result, setResult] = useState<ComplianceResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [stats, setStats] = useState({
    frameworksSupported: 5,
    documentsChecked: 0,
    avgComplianceScore: 0,
    issuesResolved: 0,
  });

  useEffect(() => {
    loadDocuments();
    loadStats();
  }, []);

  const loadDocuments = async () => {
    try {
      const res = await fetch("/api/documents/list");
      const data = await res.json();
      setDocuments(data.documents || []);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  const loadStats = async () => {
    try {
      const res = await fetch("/api/compliance");
      const data = await res.json();
      if (data.stats) {
        setStats(data.stats);
      }
    } catch {
      // ignore
    }
  };

  const toggleFramework = (id: string) => {
    setSelectedFrameworks((prev) =>
      prev.includes(id) ? prev.filter((f) => f !== id) : [...prev, id]
    );
  };

  const runComplianceCheck = async () => {
    if (!selectedDoc) {
      toast.error("Please select a document to check");
      return;
    }
    if (selectedFrameworks.length === 0) {
      toast.error("Please select at least one compliance framework");
      return;
    }
    setAnalyzing(true);
    setResult(null);
    try {
      const res = await fetch("/api/compliance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          documentId: selectedDoc,
          frameworks: selectedFrameworks,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setResult(data.result);
      toast.success(
        `Compliance check complete! Overall score: ${data.result.overallScore}%`
      );
      loadStats();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Compliance check failed. Please try again."
      );
    } finally {
      setAnalyzing(false);
    }
  };

  const exportReport = () => {
    if (!result) {
      toast.error("No compliance results to export");
      return;
    }
    const selectedDocObj = documents.find((d) => d.id === selectedDoc);
    const date = new Date().toLocaleString();
    const lines: string[] = [];
    lines.push("===========================================");
    lines.push("       LexAI Compliance Check Report       ");
    lines.push("===========================================");
    lines.push("");
    lines.push(`Generated: ${date}`);
    lines.push(`Document: ${selectedDocObj?.title || "Unknown"}`);
    lines.push(
      `Document Type: ${selectedDocObj?.docType || "Unknown"}`
    );
    lines.push(
      `Frameworks Checked: ${selectedFrameworks
        .map((id) => FRAMEWORKS.find((f) => f.id === id)?.name || id)
        .join(", ")}`
    );
    lines.push("");
    lines.push("-------------------------------------------");
    lines.push("OVERALL COMPLIANCE SCORE");
    lines.push("-------------------------------------------");
    lines.push(`Score: ${result.overallScore}% (${getScoreLabel(result.overallScore)})`);
    lines.push("");
    lines.push("-------------------------------------------");
    lines.push("PER-FRAMEWORK BREAKDOWN");
    lines.push("-------------------------------------------");
    result.frameworks.forEach((fw) => {
      lines.push("");
      lines.push(`>> ${fw.name}: ${fw.score}% (${statusConfig[fw.status]?.label || fw.status})`);
      fw.requirements.forEach((r) => {
        const symbol =
          r.status === "pass"
            ? "[PASS]"
            : r.status === "fail"
            ? "[FAIL]"
            : "[WARN]";
        lines.push(`   ${symbol} ${r.name}`);
        if (r.detail) lines.push(`         ${r.detail}`);
      });
    });
    lines.push("");
    lines.push("-------------------------------------------");
    lines.push("ISSUES FOUND");
    lines.push("-------------------------------------------");
    if (result.issues.length === 0) {
      lines.push("No issues found.");
    } else {
      result.issues.forEach((iss, i) => {
        lines.push("");
        lines.push(`${i + 1}. [${iss.severity.toUpperCase()}] ${iss.description}`);
        if (iss.recommendation)
          lines.push(`   Recommendation: ${iss.recommendation}`);
        if (iss.reference) lines.push(`   Reference: ${iss.reference}`);
      });
    }
    lines.push("");
    lines.push("-------------------------------------------");
    lines.push("RECOMMENDATIONS");
    lines.push("-------------------------------------------");
    if (result.recommendations.length === 0) {
      lines.push("No additional recommendations.");
    } else {
      result.recommendations.forEach((rec, i) => {
        lines.push(`${i + 1}. ${rec}`);
      });
    }
    lines.push("");
    lines.push("===========================================");
    lines.push("       End of Compliance Report            ");
    lines.push("===========================================");

    const blob = new Blob([lines.join("\n")], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `compliance-report-${selectedDocObj?.title?.replace(/[^a-z0-9]/gi, "-").toLowerCase() || "document"}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success("Compliance report exported!");
  };

  const quickStats = useMemo(
    () => [
      {
        label: "Frameworks Supported",
        value: stats.frameworksSupported,
        icon: ShieldCheck,
        color: "from-amber-500 to-orange-500",
      },
      {
        label: "Documents Checked",
        value: stats.documentsChecked,
        icon: FileCheck,
        color: "from-emerald-500 to-teal-500",
      },
      {
        label: "Avg Compliance Score",
        value: `${stats.avgComplianceScore}%`,
        icon: TrendingUp,
        color: "from-rose-500 to-pink-500",
      },
      {
        label: "Issues Resolved",
        value: stats.issuesResolved,
        icon: Activity,
        color: "from-indigo-500 to-purple-500",
      },
    ],
    [stats]
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <h1 className="text-2xl lg:text-3xl font-bold tracking-tight flex items-center gap-2">
          <ShieldCheck className="h-7 w-7 text-primary" />
          <span className="text-gradient-animated">Compliance Checker</span>
        </h1>
        <p className="text-muted-foreground mt-1">
          Verify your documents meet regulatory and industry compliance
          standards
        </p>
      </motion.div>

      {/* Quick Stats */}
      <motion.div
        initial="hidden"
        animate="visible"
        variants={{
          hidden: {},
          visible: { transition: { staggerChildren: 0.08 } },
        }}
        className="grid grid-cols-2 lg:grid-cols-4 gap-3"
      >
        {quickStats.map((stat, i) => (
          <motion.div
            key={i}
            variants={{
              hidden: { opacity: 0, y: 12 },
              visible: { opacity: 1, y: 0 },
            }}
          >
            <Card className="card-hover glass-card overflow-hidden">
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div
                    className={`h-10 w-10 rounded-xl bg-gradient-to-br ${stat.color} flex items-center justify-center shrink-0 shadow-sm`}
                  >
                    <stat.icon className="h-5 w-5 text-white" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xl font-bold truncate">
                      {stat.value}
                    </div>
                    <div className="text-xs text-muted-foreground truncate">
                      {stat.label}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </motion.div>

      {/* Configuration Card */}
      <Card className="glass-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ListChecks className="h-5 w-5 text-primary" />
            Compliance Check Configuration
          </CardTitle>
          <CardDescription>
            Select a document and one or more compliance frameworks to analyze
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Document Selector */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground flex items-center gap-2">
              <FileText className="h-4 w-4 text-muted-foreground" />
              Document to Analyze
            </label>
            {documents.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border/60 p-4 text-center">
                <FileText className="h-8 w-8 text-muted-foreground/40 mx-auto mb-2" />
                <p className="text-sm text-muted-foreground mb-3">
                  No documents uploaded yet
                </p>
                <Button
                  onClick={() => setDashboardView("upload")}
                  className="gradient-bg text-white"
                  size="sm"
                >
                  Upload a Document
                </Button>
              </div>
            ) : (
              <Select value={selectedDoc} onValueChange={setSelectedDoc}>
                <SelectTrigger className="w-full h-11">
                  <SelectValue placeholder="Select a document to check..." />
                </SelectTrigger>
                <SelectContent>
                  {documents.map((doc) => (
                    <SelectItem key={doc.id} value={doc.id}>
                      <div className="flex items-center gap-2">
                        <FileText className="h-3.5 w-3.5 text-muted-foreground" />
                        <span className="truncate">{doc.title}</span>
                        {doc.docType && (
                          <Badge
                            variant="secondary"
                            className="text-[10px] ml-1"
                          >
                            {doc.docType}
                          </Badge>
                        )}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>

          {/* Framework Selector */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-foreground">
                Compliance Frameworks
              </label>
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground">
                  {selectedFrameworks.length} selected
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 text-xs"
                  onClick={() =>
                    setSelectedFrameworks(
                      selectedFrameworks.length === FRAMEWORKS.length
                        ? []
                        : FRAMEWORKS.map((f) => f.id)
                    )
                  }
                >
                  {selectedFrameworks.length === FRAMEWORKS.length
                    ? "Clear all"
                    : "Select all"}
                </Button>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {FRAMEWORKS.map((fw) => {
                const isSelected = selectedFrameworks.includes(fw.id);
                return (
                  <motion.button
                    key={fw.id}
                    whileHover={{ y: -2 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => toggleFramework(fw.id)}
                    className={`relative text-left rounded-xl border-2 p-4 transition-all ${
                      isSelected
                        ? `${fw.bg} border-current ${fw.text} ${fw.ring} ring-2`
                        : "border-border/60 hover:border-border bg-card"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className={`h-10 w-10 rounded-lg flex items-center justify-center shrink-0 ${
                          isSelected
                            ? `bg-background/60 ${fw.text}`
                            : "bg-muted/50 text-muted-foreground"
                        }`}
                      >
                        <fw.icon className="h-5 w-5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="text-sm font-semibold truncate">
                            {fw.name}
                          </h4>
                          {isSelected && (
                            <CheckCircle2 className="h-4 w-4 shrink-0" />
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">
                          {fw.description}
                        </p>
                      </div>
                    </div>
                  </motion.button>
                );
              })}
            </div>
          </div>

          {/* Run button */}
          <div className="flex flex-col sm:flex-row gap-2 pt-2">
            <Button
              onClick={runComplianceCheck}
              disabled={
                analyzing ||
                !selectedDoc ||
                selectedFrameworks.length === 0
              }
              className="gradient-bg text-white h-11 flex-1 sm:flex-none sm:px-8"
            >
              {analyzing ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Analyzing Compliance...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4 mr-2" />
                  Run Compliance Check
                </>
              )}
            </Button>
            {result && (
              <Button
                onClick={exportReport}
                variant="outline"
                className="h-11"
              >
                <Download className="h-4 w-4 mr-2" />
                Export Report
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Loading skeleton */}
      {analyzing && (
        <Card className="card-hover">
          <CardContent className="p-8">
            <div className="flex flex-col items-center gap-4">
              <div className="h-16 w-16 rounded-2xl gradient-bg flex items-center justify-center animate-pulse">
                <ShieldCheck className="h-8 w-8 text-white" />
              </div>
              <div className="text-center space-y-2">
                <h3 className="text-lg font-semibold">
                  Running compliance analysis...
                </h3>
                <p className="text-sm text-muted-foreground">
                  Our AI is auditing your document against{" "}
                  {selectedFrameworks.length} framework
                  {selectedFrameworks.length !== 1 ? "s" : ""}. This may take a
                  moment.
                </p>
              </div>
              <div className="w-full max-w-md space-y-2">
                <div className="h-3 w-full bg-muted rounded animate-pulse" />
                <div className="h-3 w-3/4 bg-muted rounded animate-pulse" />
                <div className="h-3 w-5/6 bg-muted rounded animate-pulse" />
                <div className="h-3 w-2/3 bg-muted rounded animate-pulse" />
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Empty State */}
      {!analyzing && !result && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <Card className="border-dashed">
            <CardContent className="py-12 text-center">
              <ShieldCheck className="h-12 w-12 text-muted-foreground/40 mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">
                Ready to check compliance
              </h3>
              <p className="text-muted-foreground max-w-md mx-auto">
                Select a document and at least one compliance framework above,
                then click &ldquo;Run Compliance Check&rdquo; to get a detailed
                audit report.
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 max-w-2xl mx-auto mt-6">
                {FRAMEWORKS.map((fw) => (
                  <div
                    key={fw.id}
                    className={`flex flex-col items-center gap-1.5 p-3 rounded-lg ${fw.bg}`}
                  >
                    <fw.icon className={`h-5 w-5 ${fw.text}`} />
                    <span className="text-xs font-medium">{fw.shortName}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Results */}
      <AnimatePresence mode="wait">
        {result && !analyzing && (
          <motion.div
            key="results"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            className="animate-scale-in space-y-6"
          >
            {/* Overall Score Gauge */}
            <Card className="card-hover card-glow overflow-hidden">
              <CardHeader>
                <CardTitle className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2">
                    <ShieldCheck className="h-5 w-5 text-primary" />
                    Overall Compliance Score
                  </span>
                  <Badge
                    className={`border ${
                      result.overallScore >= 85
                        ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30"
                        : result.overallScore >= 60
                        ? "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30"
                        : "bg-red-500/10 text-red-700 dark:text-red-300 border-red-500/30"
                    }`}
                    variant="outline"
                  >
                    {getScoreLabel(result.overallScore)}
                  </Badge>
                </CardTitle>
                <CardDescription>
                  Combined compliance assessment across{" "}
                  {result.frameworks.length} framework
                  {result.frameworks.length !== 1 ? "s" : ""}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex flex-col sm:flex-row items-center gap-6">
                  {/* Circular gauge */}
                  <div className="relative flex-shrink-0">
                    <svg
                      className="h-44 w-44 -rotate-90"
                      viewBox="0 0 120 120"
                    >
                      <circle
                        cx="60"
                        cy="60"
                        r="50"
                        fill="none"
                        stroke="var(--muted)"
                        strokeWidth="10"
                      />
                      <motion.circle
                        cx="60"
                        cy="60"
                        r="50"
                        fill="none"
                        stroke={getScoreColor(result.overallScore)}
                        strokeWidth="10"
                        strokeLinecap="round"
                        strokeDasharray={`${2 * Math.PI * 50}`}
                        initial={{ strokeDashoffset: 2 * Math.PI * 50 }}
                        animate={{
                          strokeDashoffset:
                            2 * Math.PI * 50 * (1 - result.overallScore / 100),
                        }}
                        transition={{ duration: 1.5, ease: "easeOut" }}
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <motion.div
                        initial={{ opacity: 0, scale: 0.5 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: 0.3, duration: 0.4 }}
                        className="text-center"
                      >
                        <div className="text-4xl font-bold">
                          {result.overallScore}
                          <span className="text-xl">%</span>
                        </div>
                        <div className="text-[10px] text-muted-foreground uppercase tracking-wider mt-0.5">
                          Compliant
                        </div>
                      </motion.div>
                    </div>
                  </div>

                  {/* Summary stats */}
                  <div className="flex-1 w-full grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <div className="rounded-xl border border-border/60 p-3 bg-card">
                      <div className="flex items-center gap-2 mb-1">
                        <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                        <span className="text-xs text-muted-foreground">
                          Passing
                        </span>
                      </div>
                      <div className="text-xl font-bold">
                        {result.frameworks.reduce(
                          (sum, fw) =>
                            sum +
                            fw.requirements.filter(
                              (r) => r.status === "pass"
                            ).length,
                          0
                        )}
                      </div>
                    </div>
                    <div className="rounded-xl border border-border/60 p-3 bg-card">
                      <div className="flex items-center gap-2 mb-1">
                        <AlertTriangle className="h-4 w-4 text-amber-500" />
                        <span className="text-xs text-muted-foreground">
                          Warnings
                        </span>
                      </div>
                      <div className="text-xl font-bold">
                        {result.frameworks.reduce(
                          (sum, fw) =>
                            sum +
                            fw.requirements.filter(
                              (r) => r.status === "warning"
                            ).length,
                          0
                        )}
                      </div>
                    </div>
                    <div className="rounded-xl border border-border/60 p-3 bg-card col-span-2 sm:col-span-1">
                      <div className="flex items-center gap-2 mb-1">
                        <XCircle className="h-4 w-4 text-red-500" />
                        <span className="text-xs text-muted-foreground">
                          Failing
                        </span>
                      </div>
                      <div className="text-xl font-bold">
                        {result.frameworks.reduce(
                          (sum, fw) =>
                            sum +
                            fw.requirements.filter(
                              (r) => r.status === "fail"
                            ).length,
                          0
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Per-framework breakdown */}
            <div>
              <h2 className="text-lg font-semibold mb-3 flex items-center gap-2">
                <FileCheck className="h-5 w-5 text-primary" />
                Framework Breakdown
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {result.frameworks.map((fw, idx) => {
                  const meta =
                    FRAMEWORKS.find((f) => f.id === fw.id) ||
                    FRAMEWORKS[0];
                  const status = statusConfig[fw.status] || statusConfig.needs_attention;
                  const passCount = fw.requirements.filter(
                    (r) => r.status === "pass"
                  ).length;
                  const totalCount = fw.requirements.length;
                  return (
                    <motion.div
                      key={`${fw.id}-${idx}`}
                      initial={{ opacity: 0, y: 16 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      transition={{ delay: idx * 0.08, duration: 0.3 }}
                    >
                      <Card className="card-hover h-full flex flex-col">
                        <CardHeader className="pb-3">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <div
                                className={`h-9 w-9 rounded-lg flex items-center justify-center ${meta.bg}`}
                              >
                                <meta.icon className={`h-4.5 w-4.5 ${meta.text}`} />
                              </div>
                              <div>
                                <CardTitle className="text-base">
                                  {fw.name}
                                </CardTitle>
                                <CardDescription className="text-xs">
                                  {passCount}/{totalCount} requirements met
                                </CardDescription>
                              </div>
                            </div>
                            <Badge
                              variant="outline"
                              className={`border ${status.color}`}
                            >
                              <span
                                className={`h-1.5 w-1.5 rounded-full mr-1 ${status.dot}`}
                              />
                              {fw.score}%
                            </Badge>
                          </div>
                        </CardHeader>
                        <CardContent className="flex-1 overflow-hidden flex flex-col">
                          <ScrollArea className="max-h-64 flex-1 -mx-1 px-1">
                            <div className="space-y-1.5">
                              {fw.requirements.length === 0 ? (
                                <p className="text-xs text-muted-foreground text-center py-3">
                                  No requirements checked
                                </p>
                              ) : (
                                fw.requirements.map((req, ri) => {
                                  const cfg =
                                    requirementStatusConfig[req.status] ||
                                    requirementStatusConfig.warning;
                                  return (
                                    <div
                                      key={ri}
                                      className="flex items-start gap-2 p-2 rounded-lg hover:bg-accent/50 transition-colors"
                                    >
                                      <div
                                        className={`h-5 w-5 rounded flex items-center justify-center shrink-0 ${cfg.bg}`}
                                      >
                                        <cfg.icon
                                          className={`h-3 w-3 ${cfg.color}`}
                                        />
                                      </div>
                                      <div className="flex-1 min-w-0">
                                        <p className="text-xs font-medium leading-tight">
                                          {req.name}
                                        </p>
                                        {req.detail && (
                                          <p className="text-[11px] text-muted-foreground mt-0.5 leading-snug">
                                            {req.detail}
                                          </p>
                                        )}
                                      </div>
                                    </div>
                                  );
                                })
                              )}
                            </div>
                          </ScrollArea>
                        </CardContent>
                      </Card>
                    </motion.div>
                  );
                })}
              </div>
            </div>

            {/* Issues Found */}
            <Card className="card-hover">
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <AlertCircle className="h-5 w-5 text-amber-500" />
                      Issues Found
                    </CardTitle>
                    <CardDescription>
                      {result.issues.length === 0
                        ? "No compliance issues detected"
                        : `${result.issues.length} compliance issue${
                            result.issues.length !== 1 ? "s" : ""
                          } identified`}
                    </CardDescription>
                  </div>
                  {result.issues.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {(["critical", "high", "medium", "low"] as const).map(
                        (sev) => {
                          const count = result.issues.filter(
                            (i) => i.severity === sev
                          ).length;
                          if (count === 0) return null;
                          const cfg = severityConfig[sev];
                          return (
                            <Badge
                              key={sev}
                              variant="outline"
                              className={`text-xs ${cfg.color}`}
                            >
                              {count} {cfg.label}
                            </Badge>
                          );
                        }
                      )}
                    </div>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                {result.issues.length === 0 ? (
                  <div className="py-8 text-center">
                    <CheckCircle2 className="h-10 w-10 text-emerald-500 mx-auto mb-2" />
                    <p className="text-sm font-medium">
                      All clear! No issues detected.
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Your document meets the checked compliance requirements.
                    </p>
                  </div>
                ) : (
                  <ScrollArea className="max-h-96">
                    <div className="space-y-3">
                      <AnimatePresence>
                        {result.issues.map((issue, i) => {
                          const cfg =
                            severityConfig[issue.severity] ||
                            severityConfig.medium;
                          return (
                            <motion.div
                              key={i}
                              initial={{ opacity: 0, x: -10 }}
                              animate={{ opacity: 1, x: 0 }}
                              transition={{ delay: i * 0.05 }}
                              className={`rounded-xl border p-3 ${cfg.color}`}
                            >
                              <div className="flex items-start gap-3">
                                <div
                                  className={`h-7 w-7 rounded-lg flex items-center justify-center shrink-0 ${cfg.color}`}
                                >
                                  <cfg.icon className="h-4 w-4" />
                                </div>
                                <div className="flex-1 min-w-0 space-y-1.5">
                                  <div className="flex items-start justify-between gap-2 flex-wrap">
                                    <Badge
                                      variant="outline"
                                      className={`text-[10px] ${cfg.color}`}
                                    >
                                      {cfg.label}
                                    </Badge>
                                    {issue.reference && (
                                      <span className="text-[11px] text-muted-foreground font-mono">
                                        {issue.reference}
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-sm font-medium">
                                    {issue.description}
                                  </p>
                                  {issue.recommendation && (
                                    <div className="flex items-start gap-1.5 mt-1.5 p-2 rounded-lg bg-background/60">
                                      <Lightbulb className="h-3.5 w-3.5 text-amber-500 shrink-0 mt-0.5" />
                                      <p className="text-xs text-muted-foreground">
                                        <span className="font-semibold text-foreground">
                                          Fix:{" "}
                                        </span>
                                        {issue.recommendation}
                                      </p>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </motion.div>
                          );
                        })}
                      </AnimatePresence>
                    </div>
                  </ScrollArea>
                )}
              </CardContent>
            </Card>

            {/* Recommendations */}
            {result.recommendations.length > 0 && (
              <Card className="card-hover bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-950/20 dark:to-orange-950/20 border-amber-200/50 dark:border-amber-800/30">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Lightbulb className="h-5 w-5 text-amber-500" />
                    AI Recommendations
                  </CardTitle>
                  <CardDescription>
                    Actionable suggestions to improve compliance
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {result.recommendations.map((rec, i) => (
                      <motion.div
                        key={i}
                        initial={{ opacity: 0, y: 8 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ delay: i * 0.06 }}
                        className="flex items-start gap-3 p-3 rounded-lg bg-background/60 border border-amber-200/30 dark:border-amber-800/20"
                      >
                        <div className="h-6 w-6 rounded-full gradient-bg flex items-center justify-center shrink-0 text-white text-xs font-bold">
                          {i + 1}
                        </div>
                        <p className="text-sm leading-relaxed">{rec}</p>
                      </motion.div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Footer Actions */}
            <div className="flex flex-col sm:flex-row gap-2 justify-end pt-2">
              <Button
                onClick={runComplianceCheck}
                variant="outline"
                disabled={analyzing}
                className="h-11"
              >
                <RefreshCw className="h-4 w-4 mr-2" />
                Re-run Check
              </Button>
              <Button
                onClick={exportReport}
                className="gradient-bg text-white h-11 sm:px-8"
              >
                <Download className="h-4 w-4 mr-2" />
                Export Compliance Report
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
