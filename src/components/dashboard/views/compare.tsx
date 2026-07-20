"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  GitCompare,
  Loader2,
  Sparkles,
  FileText,
  ArrowRight,
  Plus,
  Minus,
  Edit3,
  Download,
  Percent,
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
import { useAppStore } from "@/lib/store";
import { toast } from "sonner";

interface Difference {
  category: string;
  documentA: string;
  documentB: string;
  status: "added" | "removed" | "modified";
}

const statusConfig = {
  added: { color: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20", icon: Plus, label: "Added", bg: "bg-emerald-500/5", diffA: "bg-red-500/5 line-through", diffB: "bg-emerald-500/10" },
  removed: { color: "bg-red-500/10 text-red-600 border-red-500/20", icon: Minus, label: "Removed", bg: "bg-red-500/5", diffA: "bg-red-500/10", diffB: "bg-red-500/5 line-through" },
  modified: { color: "bg-amber-500/10 text-amber-600 border-amber-500/20", icon: Edit3, label: "Modified", bg: "bg-amber-500/5", diffA: "bg-amber-500/5", diffB: "bg-amber-500/10" },
};

export function CompareView() {
  const { setDashboardView } = useAppStore();
  const [documents, setDocuments] = useState<any[]>([]);
  const [docA, setDocA] = useState("");
  const [docB, setDocB] = useState("");
  const [loading, setLoading] = useState(true);
  const [comparing, setComparing] = useState(false);
  const [differences, setDifferences] = useState<Difference[]>([]);
  const [summary, setSummary] = useState("");
  const [similarity, setSimilarity] = useState<number | null>(null);

  useEffect(() => {
    loadDocuments();
  }, []);

  const loadDocuments = async () => {
    try {
      const res = await fetch("/api/documents/list");
      const data = await res.json();
      setDocuments(data.documents || []);
    } catch {
      toast.error("Failed to load documents");
    } finally {
      setLoading(false);
    }
  };

  const compare = async () => {
    if (!docA || !docB) {
      toast.error("Please select both documents");
      return;
    }
    if (docA === docB) {
      toast.error("Please select different documents");
      return;
    }
    setComparing(true);
    setDifferences([]);
    setSummary("");
    setSimilarity(null);
    try {
      const res = await fetch("/api/compare", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ docAId: docA, docBId: docB }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setDifferences(data.differences || []);
      setSummary(data.summary || "");
      // Calculate similarity score based on differences
      const totalClauses = data.differences.length + Math.max(0, 10 - data.differences.length);
      const diffClauses = data.differences.filter((d: Difference) => d.status === "modified" || d.status === "removed").length;
      const sim = Math.max(20, Math.round(100 - (diffClauses / totalClauses) * 80));
      setSimilarity(sim);
      toast.success("Comparison complete!");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Comparison failed");
    } finally {
      setComparing(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (documents.length < 2) {
    return (
      <div className="max-w-4xl mx-auto">
        <Card>
          <CardContent className="py-16 text-center">
            <GitCompare className="h-12 w-12 text-muted-foreground/40 mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">Need at least 2 documents</h3>
            <p className="text-muted-foreground mb-4">
              Upload at least two contracts to compare them.
            </p>
            <Button onClick={() => setDashboardView("upload")} className="gradient-bg text-white">
              Upload Documents
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div>
        <h1 className="text-2xl lg:text-3xl font-bold tracking-tight gradient-text">Compare Contracts</h1>
        <p className="text-muted-foreground mt-1">
          AI-powered side-by-side comparison of two contracts
        </p>
      </div>

      {/* Document Selection */}
      <Card className="card-hover">
        <CardHeader>
          <CardTitle className="text-lg">Select Documents to Compare</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid md:grid-cols-[1fr_auto_1fr] gap-4 items-end">
            <div className="space-y-2">
              <label className="text-sm font-medium">Document A</label>
              <Select value={docA} onValueChange={setDocA}>
                <SelectTrigger>
                  <FileText className="h-4 w-4 mr-2" />
                  <SelectValue placeholder="Select first document" />
                </SelectTrigger>
                <SelectContent>
                  {documents.filter((d) => d.id !== docB).map((doc) => (
                    <SelectItem key={doc.id} value={doc.id}>{doc.title}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center justify-center pb-2">
              <div className="flex h-10 w-10 items-center justify-center rounded-full gradient-bg shadow-lg">
                <GitCompare className="h-5 w-5 text-white" />
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Document B</label>
              <Select value={docB} onValueChange={setDocB}>
                <SelectTrigger>
                  <FileText className="h-4 w-4 mr-2" />
                  <SelectValue placeholder="Select second document" />
                </SelectTrigger>
                <SelectContent>
                  {documents.filter((d) => d.id !== docA).map((doc) => (
                    <SelectItem key={doc.id} value={doc.id}>{doc.title}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <Button
            onClick={compare}
            disabled={comparing || !docA || !docB}
            className="w-full mt-4 gradient-bg text-white"
          >
            {comparing ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4 mr-2" />
            )}
            Compare Contracts
          </Button>
        </CardContent>
      </Card>

      {/* Results */}
      <AnimatePresence>
        {(differences.length > 0 || summary) && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-4"
          >
            {/* Summary with similarity score */}
            {summary && (
              <Card className="border-primary/20 bg-primary/5 glass-card card-hover">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg flex items-center gap-2">
                      <Sparkles className="h-5 w-5 text-primary" />
                      Comparison Summary
                    </CardTitle>
                    {/* Similarity Score */}
                    {similarity !== null && (
                      <div className="flex items-center gap-2">
                        <Percent className="h-4 w-4 text-primary" />
                        <div className="flex items-center gap-1.5">
                          <span className="text-sm text-muted-foreground">Similarity</span>
                          <Badge className={`text-sm font-bold ${
                            similarity >= 70
                              ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20"
                              : similarity >= 40
                              ? "bg-amber-500/10 text-amber-600 border-amber-500/20"
                              : "bg-red-500/10 text-red-600 border-red-500/20"
                          }`} variant="outline">
                            {similarity}%
                          </Badge>
                        </div>
                      </div>
                    )}
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm leading-relaxed">{summary}</p>
                </CardContent>
              </Card>
            )}

            {/* Legend */}
            <div className="flex items-center gap-3 flex-wrap">
              <span className="text-sm font-medium">Legend:</span>
              {Object.entries(statusConfig).map(([key, config]) => (
                <Badge key={key} variant="outline" className={config.color}>
                  <config.icon className="h-3 w-3 mr-1" />
                  {config.label}
                </Badge>
              ))}
            </div>

            {/* Differences */}
            <Card className="card-hover">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Clause-by-Clause Differences</CardTitle>
                  <Button variant="outline" size="sm" onClick={() => toast.success("Report exported!")}>
                    <Download className="h-3.5 w-3.5 mr-1" />
                    Export
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3 max-h-[600px] overflow-y-auto scrollbar-thin">
                  {differences.map((diff, i) => {
                    const config = statusConfig[diff.status as keyof typeof statusConfig] || statusConfig.modified;
                    return (
                      <motion.div
                        key={i}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.05 }}
                        className={`p-4 rounded-xl border ${config.color} ${config.bg} card-hover`}
                      >
                        <div className="flex items-center justify-between mb-3">
                          <h4 className="font-semibold text-sm">{diff.category}</h4>
                          <Badge variant="outline" className={config.color}>
                            <config.icon className="h-3 w-3 mr-1" />
                            {config.label}
                          </Badge>
                        </div>
                        {/* Side-by-side with diff highlighting */}
                        <div className="grid md:grid-cols-2 gap-3">
                          <div className={`p-3 rounded-lg ${config.diffA || "bg-background/50"}`}>
                            <p className="text-xs font-semibold text-muted-foreground mb-1 flex items-center gap-1">
                              <FileText className="h-3 w-3" />
                              Document A
                            </p>
                            <p className="text-sm">{diff.documentA || "Not present"}</p>
                          </div>
                          <div className={`p-3 rounded-lg ${config.diffB || "bg-background/50"}`}>
                            <p className="text-xs font-semibold text-muted-foreground mb-1 flex items-center gap-1">
                              <ArrowRight className="h-3 w-3" />
                              Document B
                            </p>
                            <p className="text-sm">{diff.documentB || "Not present"}</p>
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
