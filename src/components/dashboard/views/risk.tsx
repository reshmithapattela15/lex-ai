"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ShieldAlert,
  ShieldCheck,
  Loader2,
  Sparkles,
  AlertTriangle,
  FileWarning,
  Download,
  TrendingUp,
  XCircle,
  AlertCircle,
  CheckCircle2,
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
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { useAppStore } from "@/lib/store";
import { toast } from "sonner";

interface Risk {
  id: string;
  type: string;
  severity: string;
  text: string;
  suggestion: string;
}

const severityConfig = {
  critical: { color: "bg-red-900/10 text-red-800 border-red-900/30", icon: XCircle, label: "Critical" },
  high: { color: "bg-red-500/10 text-red-600 border-red-500/20", icon: AlertTriangle, label: "High" },
  medium: { color: "bg-amber-500/10 text-amber-600 border-amber-500/20", icon: AlertCircle, label: "Medium" },
  low: { color: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20", icon: CheckCircle2, label: "Low" },
};

export function RiskView() {
  const { selectedDocumentId, setDashboardView } = useAppStore();
  const [documents, setDocuments] = useState<any[]>([]);
  const [selectedDoc, setSelectedDoc] = useState<string>("");
  const [risks, setRisks] = useState<Risk[]>([]);
  const [score, setScore] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);

  useEffect(() => {
    loadDocuments();
  }, []);

  const loadDocuments = async () => {
    try {
      const res = await fetch("/api/documents/list");
      const data = await res.json();
      setDocuments(data.documents || []);
      if (data.documents?.length > 0) {
        const docId = selectedDocumentId || data.documents[0].id;
        setSelectedDoc(docId);
        loadRisks(docId);
      } else {
        setLoading(false);
      }
    } catch {
      setLoading(false);
    }
  };

  const loadRisks = async (docId: string) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/documents/analyze?documentId=${docId}`);
      const data = await res.json();
      setRisks(data.document?.risks || []);
      setScore(data.document?.riskScore || "");
    } catch {
      toast.error("Failed to load risks");
    } finally {
      setLoading(false);
    }
  };

  const detectRisks = async () => {
    if (!selectedDoc) return;
    setAnalyzing(true);
    try {
      const res = await fetch("/api/risks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ documentId: selectedDoc }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setRisks(data.risks);
      setScore(data.score);
      toast.success(`Found ${data.risks.length} risks!`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Risk detection failed");
    } finally {
      setAnalyzing(false);
    }
  };

  const severityData = ["critical", "high", "medium", "low"].map((sev) => ({
    name: sev.charAt(0).toUpperCase() + sev.slice(1),
    count: risks.filter((r) => r.severity === sev).length,
  }));

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (documents.length === 0) {
    return (
      <div className="max-w-4xl mx-auto">
        <Card>
          <CardContent className="py-16 text-center">
            <ShieldAlert className="h-12 w-12 text-muted-foreground/40 mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">No documents to analyze</h3>
            <p className="text-muted-foreground mb-4">
              Upload a contract to detect legal risks.
            </p>
            <Button onClick={() => setDashboardView("upload")} className="gradient-bg text-white">
              Upload Document
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold tracking-tight">Risk Detection</h1>
          <p className="text-muted-foreground mt-1">
            AI-powered identification of legal risks in your contracts
          </p>
        </div>
        <div className="flex gap-2">
          <Select value={selectedDoc} onValueChange={(v) => { setSelectedDoc(v); loadRisks(v); }}>
            <SelectTrigger className="w-full sm:w-56">
              <SelectValue placeholder="Select document" />
            </SelectTrigger>
            <SelectContent>
              {documents.map((doc) => (
                <SelectItem key={doc.id} value={doc.id}>{doc.title}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button onClick={detectRisks} disabled={analyzing} className="gradient-bg text-white">
            {analyzing ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4 mr-2" />
            )}
            {risks.length > 0 ? "Re-scan" : "Detect Risks"}
          </Button>
        </div>
      </div>

      {risks.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center">
            {score ? (
              <>
                <ShieldCheck className="h-12 w-12 text-emerald-500 mx-auto mb-4" />
                <h3 className="text-lg font-semibold mb-2">No risks detected!</h3>
                <p className="text-muted-foreground">
                  This document appears to be low-risk. Great job!
                </p>
              </>
            ) : (
              <>
                <ShieldAlert className="h-12 w-12 text-muted-foreground/40 mx-auto mb-4" />
                <h3 className="text-lg font-semibold mb-2">Ready to scan</h3>
                <p className="text-muted-foreground mb-4">
                  Click "Detect Risks" to scan this document for legal risks.
                </p>
                <div className="grid sm:grid-cols-2 gap-2 max-w-md mx-auto mt-6">
                  {["Missing signatures", "Unclear payment terms", "Unlimited liability", "Termination risks", "Hidden obligations", "Confidentiality issues", "Auto-renewal risks"].map((type) => (
                    <div key={type} className="flex items-center gap-2 text-xs text-muted-foreground p-2 rounded-lg bg-muted/50">
                      <FileWarning className="h-3 w-3 text-amber-500" />
                      {type}
                    </div>
                  ))}
                </div>
              </>
            )}
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Risk Score Overview */}
          <div className="grid md:grid-cols-3 gap-4">
            <Card className="md:col-span-2">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ShieldAlert className="h-5 w-5 text-primary" />
                  Risk Assessment
                </CardTitle>
                <CardDescription>Overall risk evaluation</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-6">
                  <div className="relative">
                    <div className="flex h-24 w-24 items-center justify-center rounded-full border-8 border-primary/20">
                      <div className="text-center">
                        <div className="text-2xl font-bold">{risks.length}</div>
                        <div className="text-xs text-muted-foreground">risks</div>
                      </div>
                    </div>
                  </div>
                  <div className="flex-1">
                    <Badge
                      className={`text-sm ${
                        score === "critical"
                          ? "bg-red-900/10 text-red-800 border-red-900/30"
                          : score === "high"
                          ? "bg-red-500/10 text-red-600 border-red-500/20"
                          : score === "medium"
                          ? "bg-amber-500/10 text-amber-600 border-amber-500/20"
                          : "bg-emerald-500/10 text-emerald-600 border-emerald-500/20"
                      }`}
                      variant="outline"
                    >
                      Overall Risk: {score}
                    </Badge>
                    <p className="text-sm text-muted-foreground mt-2">
                      {risks.filter((r) => r.severity === "critical" || r.severity === "high").length} high-priority items need attention
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">By Severity</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={140}>
                  <BarChart data={severityData}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border/40" />
                    <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                    <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "var(--popover)",
                        border: "1px solid var(--border)",
                        borderRadius: "12px",
                        fontSize: "12px",
                      }}
                    />
                    <Bar dataKey="count" fill="#8b4513" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>

          {/* Risk Report */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Risk Report</CardTitle>
                  <CardDescription>Detailed findings and recommendations</CardDescription>
                </div>
                <Button variant="outline" size="sm" onClick={() => toast.success("Risk report exported!")}>
                  <Download className="h-3.5 w-3.5 mr-1" />
                  Export
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-3 max-h-[600px] overflow-y-auto scrollbar-thin">
                <AnimatePresence>
                  {risks.map((risk, i) => {
                    const config = severityConfig[risk.severity as keyof typeof severityConfig] || severityConfig.low;
                    return (
                      <motion.div
                        key={risk.id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.05 }}
                        className={`p-4 rounded-xl border ${config.color}`}
                      >
                        <div className="flex items-start gap-3">
                          <div className={`flex h-8 w-8 items-center justify-center rounded-lg shrink-0 ${config.color}`}>
                            <config.icon className="h-4 w-4" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-2 flex-wrap">
                              <Badge variant="outline" className={config.color}>
                                {config.label}
                              </Badge>
                              <span className="text-sm font-medium">{risk.type}</span>
                            </div>
                            <div className="space-y-2">
                              <div className="p-2 rounded-lg bg-background/50">
                                <p className="text-xs font-semibold text-muted-foreground mb-1">
                                  RISKY TEXT
                                </p>
                                <p className="text-sm italic">&ldquo;{risk.text}&rdquo;</p>
                              </div>
                              <div className="p-2 rounded-lg bg-background/50">
                                <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 mb-1">
                                  RECOMMENDATION
                                </p>
                                <p className="text-sm">{risk.suggestion}</p>
                              </div>
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
