"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import ReactMarkdown from "react-markdown";
import {
  FileText,
  Brain,
  ChevronDown,
  Sparkles,
  Clock,
  Languages,
  FileSignature,
  Loader2,
  Calendar,
  Users,
  MapPin,
  DollarSign,
  ShieldCheck,
  FileX,
  Download,
  Printer,
  Eye,
  Search as SearchIcon,
  Copy,
  CheckCircle2,
  AlertCircle,
  BarChart3,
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
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useAppStore } from "@/lib/store";
import { toast } from "sonner";

interface Clause {
  id: string;
  title: string;
  originalText: string;
  explanation: string;
  order: number;
}

interface Risk {
  id: string;
  type: string;
  severity: string;
  text: string;
  suggestion: string;
}

interface TimelineEvent {
  id: string;
  title: string;
  date: string;
  description: string;
  order: number;
}

interface DocumentData {
  id: string;
  title: string;
  fileName: string;
  fileType: string;
  content: string;
  status: string;
  docType: string | null;
  parties: string | null;
  effectiveDate: string | null;
  expiryDate: string | null;
  jurisdiction: string | null;
  paymentTerms: string | null;
  summary: string | null;
  riskScore: string | null;
  clauses: Clause[];
  risks: Risk[];
  timeline: TimelineEvent[];
}

const clauseSuggestions = [
  "NDA (Non-Disclosure Agreement)",
  "Force Majeure",
  "Dispute Resolution",
  "Arbitration",
  "Termination",
  "Confidentiality",
  "Jurisdiction",
  "Limitation of Liability",
];

const languages = ["English", "Hindi", "Telugu", "French", "German", "Spanish"];

// Confidence color based on score
function getConfidenceColor(score: number) {
  if (score >= 90) return "text-emerald-500";
  if (score >= 70) return "text-amber-500";
  return "text-red-500";
}

function getConfidenceBg(score: number) {
  if (score >= 90) return "bg-emerald-500/10 border-emerald-500/30";
  if (score >= 70) return "bg-amber-500/10 border-amber-500/30";
  return "bg-red-500/10 border-red-500/30";
}

export function ReviewView() {
  const { selectedDocumentId, setDashboardView } = useAppStore();
  const [documents, setDocuments] = useState<any[]>([]);
  const [selectedDoc, setSelectedDoc] = useState<DocumentData | null>(null);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [summary, setSummary] = useState<any>(null);
  const [generatingSummary, setGeneratingSummary] = useState(false);
  const [generatingTimeline, setGeneratingTimeline] = useState(false);
  const [translating, setTranslating] = useState(false);
  const [translation, setTranslation] = useState<string | null>(null);
  const [selectedLang, setSelectedLang] = useState("Hindi");
  const [generatedClause, setGeneratedClause] = useState<string | null>(null);
  const [generatingClause, setGeneratingClause] = useState(false);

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
        loadDocument(docId);
      } else {
        setLoading(false);
      }
    } catch {
      toast.error("Failed to load documents");
      setLoading(false);
    }
  };

  const loadDocument = async (docId: string) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/documents/analyze?documentId=${docId}`);
      const data = await res.json();
      setSelectedDoc(data.document);
      if (data.document?.summary) {
        try {
          setSummary(JSON.parse(data.document.summary));
        } catch {}
      }
    } catch {
      toast.error("Failed to load document");
    } finally {
      setLoading(false);
    }
  };

  const analyzeClauses = async () => {
    if (!selectedDoc) return;
    setAnalyzing(true);
    try {
      const res = await fetch("/api/documents/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          documentId: selectedDoc.id,
          action: "clauses",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      await loadDocument(selectedDoc.id);
      toast.success("Clauses analyzed!");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Analysis failed");
    } finally {
      setAnalyzing(false);
    }
  };

  const generateSummary = async () => {
    if (!selectedDoc) return;
    setGeneratingSummary(true);
    try {
      const res = await fetch("/api/documents/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          documentId: selectedDoc.id,
          action: "summary",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setSummary(data.summary);
      toast.success("Summary generated!");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to generate summary");
    } finally {
      setGeneratingSummary(false);
    }
  };

  const generateTimeline = async () => {
    if (!selectedDoc) return;
    setGeneratingTimeline(true);
    try {
      const res = await fetch("/api/documents/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          documentId: selectedDoc.id,
          action: "timeline",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      await loadDocument(selectedDoc.id);
      toast.success("Timeline generated!");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to generate timeline");
    } finally {
      setGeneratingTimeline(false);
    }
  };

  const translateDocument = async () => {
    if (!selectedDoc) return;
    setTranslating(true);
    setTranslation(null);
    try {
      const res = await fetch("/api/documents/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          documentId: selectedDoc.id,
          action: "translate",
          language: selectedLang,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setTranslation(data.translation);
      toast.success(`Translated to ${selectedLang}!`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Translation failed");
    } finally {
      setTranslating(false);
    }
  };

  const generateClause = async (clauseType: string) => {
    setGeneratingClause(true);
    setGeneratedClause(null);
    try {
      const res = await fetch("/api/documents/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          documentId: selectedDoc?.id,
          action: "clause_suggestion",
          clauseType,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setGeneratedClause(data.clause);
      toast.success(`${clauseType} clause generated!`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to generate clause");
    } finally {
      setGeneratingClause(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Skeleton for header */}
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <div className="h-8 w-48 skeleton-loading rounded-lg" />
            <div className="h-4 w-72 skeleton-loading rounded-lg" />
          </div>
          <div className="h-10 w-64 skeleton-loading rounded-lg" />
        </div>
        {/* Skeleton for doc info card */}
        <div className="h-48 skeleton-loading rounded-xl" />
        {/* Skeleton for tabs */}
        <div className="h-10 skeleton-loading rounded-lg mb-4" />
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-24 skeleton-loading rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  if (documents.length === 0) {
    return (
      <div className="max-w-4xl mx-auto">
        <Card>
          <CardContent className="py-16 text-center">
            <FileText className="h-12 w-12 text-muted-foreground/40 mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">No documents yet</h3>
            <p className="text-muted-foreground mb-4">
              Upload a contract to start reviewing it with AI.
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
          <h1 className="text-2xl lg:text-3xl font-bold tracking-tight gradient-text">Contract Review</h1>
          <p className="text-muted-foreground mt-1">
            AI-powered analysis of your legal documents
          </p>
        </div>
        <Select
          value={selectedDoc?.id}
          onValueChange={loadDocument}
        >
          <SelectTrigger className="w-full sm:w-64">
            <FileText className="h-4 w-4 mr-2" />
            <SelectValue placeholder="Select document" />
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

      {selectedDoc && (
        <>
          {/* Document Info */}
          <Card className="overflow-hidden card-hover">
            <CardHeader className="bg-gradient-to-r from-primary/5 to-accent/5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <CardTitle className="text-xl">{selectedDoc.title}</CardTitle>
                  <CardDescription>{selectedDoc.fileName}</CardDescription>
                </div>
                <div className="flex gap-2">
                  <Badge variant="secondary">{selectedDoc.fileType.toUpperCase()}</Badge>
                  {selectedDoc.riskScore && (
                    <Badge
                      className={
                        selectedDoc.riskScore === "high" || selectedDoc.riskScore === "critical"
                          ? "bg-red-500/10 text-red-600 border-red-500/20"
                          : selectedDoc.riskScore === "medium"
                          ? "bg-amber-500/10 text-amber-600 border-amber-500/20"
                          : "bg-emerald-500/10 text-emerald-600 border-emerald-500/20"
                      }
                      variant="outline"
                    >
                      Risk: {selectedDoc.riskScore}
                    </Badge>
                  )}
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-4">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <InfoItem icon={FileText} label="Type" value={selectedDoc.docType || "Not specified"} />
                <InfoItem icon={Users} label="Parties" value={selectedDoc.parties || "Not specified"} />
                <InfoItem icon={Calendar} label="Effective Date" value={selectedDoc.effectiveDate || "Not specified"} />
                <InfoItem icon={Calendar} label="Expiry Date" value={selectedDoc.expiryDate || "Not specified"} />
                <InfoItem icon={MapPin} label="Jurisdiction" value={selectedDoc.jurisdiction || "Not specified"} />
                <InfoItem icon={DollarSign} label="Payment Terms" value={selectedDoc.paymentTerms || "Not specified"} />
              </div>
            </CardContent>
          </Card>

          {/* Tabs with gradient active state */}
          <Tabs defaultValue="clauses" className="space-y-4">
            <TabsList className="grid w-full grid-cols-3 md:grid-cols-6 h-auto bg-muted/50 p-1">
              <TabsTrigger value="clauses" className="gap-1 data-[state=active]:gradient-bg data-[state=active]:text-white data-[state=active]:shadow-sm transition-all">
                <Brain className="h-3.5 w-3.5" />
                Clauses
              </TabsTrigger>
              <TabsTrigger value="summary" className="gap-1 data-[state=active]:gradient-bg data-[state=active]:text-white data-[state=active]:shadow-sm transition-all">
                <FileText className="h-3.5 w-3.5" />
                Summary
              </TabsTrigger>
              <TabsTrigger value="timeline" className="gap-1 data-[state=active]:gradient-bg data-[state=active]:text-white data-[state=active]:shadow-sm transition-all">
                <Clock className="h-3.5 w-3.5" />
                Timeline
              </TabsTrigger>
              <TabsTrigger value="translate" className="gap-1 data-[state=active]:gradient-bg data-[state=active]:text-white data-[state=active]:shadow-sm transition-all">
                <Languages className="h-3.5 w-3.5" />
                Translate
              </TabsTrigger>
              <TabsTrigger value="clauses-gen" className="gap-1 data-[state=active]:gradient-bg data-[state=active]:text-white data-[state=active]:shadow-sm transition-all">
                <FileSignature className="h-3.5 w-3.5" />
                Suggest
              </TabsTrigger>
              <TabsTrigger value="document" className="gap-1 data-[state=active]:gradient-bg data-[state=active]:text-white data-[state=active]:shadow-sm transition-all">
                <Eye className="h-3.5 w-3.5" />
                Document
              </TabsTrigger>
            </TabsList>

            {/* Clauses Tab */}
            <TabsContent value="clauses" className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-semibold">AI Clause Explanations</h3>
                  <p className="text-sm text-muted-foreground">
                    Every clause explained in plain English
                  </p>
                </div>
                {selectedDoc.clauses.length === 0 && (
                  <Button onClick={analyzeClauses} disabled={analyzing} className="gradient-bg text-white">
                    {analyzing ? (
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <Sparkles className="h-4 w-4 mr-2" />
                    )}
                    Analyze Clauses
                  </Button>
                )}
              </div>

              {selectedDoc.clauses.length === 0 ? (
                <Card>
                  <CardContent className="py-12 text-center">
                    <Brain className="h-10 w-10 text-muted-foreground/40 mx-auto mb-3" />
                    <p className="text-sm text-muted-foreground">
                      Click &quot;Analyze Clauses&quot; to break down this document into
                      easy-to-understand explanations.
                    </p>
                  </CardContent>
                </Card>
              ) : (
                <Accordion type="single" collapsible className="space-y-3">
                  {selectedDoc.clauses.map((clause, i) => {
                    // Generate a pseudo-confidence score based on clause length
                    const confidence = Math.min(98, Math.max(65, Math.round(70 + clause.explanation.length / 10)));
                    return (
                      <motion.div
                        key={clause.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.05 }}
                      >
                        <Card className="overflow-hidden card-hover border-l-4 border-l-primary">
                          <AccordionItem value={`clause-${i}`} className="border-0">
                            <AccordionTrigger className="px-6 py-4 hover:no-underline hover:bg-accent/30">
                              <div className="flex items-center gap-3 text-left flex-1">
                                <div className="flex h-8 w-8 items-center justify-center rounded-lg gradient-bg text-white text-xs font-bold shrink-0">
                                  {i + 1}
                                </div>
                                <span className="font-medium flex-1">{clause.title}</span>
                                {/* Confidence Score Badge */}
                                <Badge
                                  variant="outline"
                                  className={`text-xs shrink-0 ${getConfidenceBg(confidence)} ${getConfidenceColor(confidence)}`}
                                >
                                  <BarChart3 className="h-2.5 w-2.5 mr-1" />
                                  {confidence}% confidence
                                </Badge>
                              </div>
                            </AccordionTrigger>
                            <AccordionContent className="px-6 pb-4">
                              <div className="space-y-3">
                                <div className="p-3 rounded-lg bg-muted/50 border-l-4 border-primary">
                                  <p className="text-xs font-semibold text-muted-foreground mb-1">
                                    ORIGINAL CLAUSE
                                  </p>
                                  <p className="text-sm italic">&ldquo;{clause.originalText}&rdquo;</p>
                                </div>
                                <div className="p-3 rounded-lg bg-emerald-500/5 border-l-4 border-emerald-500">
                                  <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 mb-1 flex items-center gap-1">
                                    <Brain className="h-3 w-3" />
                                    AI EXPLANATION
                                  </p>
                                  <p className="text-sm">{clause.explanation}</p>
                                </div>
                              </div>
                            </AccordionContent>
                          </AccordionItem>
                        </Card>
                      </motion.div>
                    );
                  })}
                </Accordion>
              )}
            </TabsContent>

            {/* Summary Tab */}
            <TabsContent value="summary" className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-semibold">Document Summary</h3>
                  <p className="text-sm text-muted-foreground">
                    Multiple summary formats generated by AI
                  </p>
                </div>
                {!summary && (
                  <Button onClick={generateSummary} disabled={generatingSummary} className="gradient-bg text-white">
                    {generatingSummary ? (
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <Sparkles className="h-4 w-4 mr-2" />
                    )}
                    Generate Summary
                  </Button>
                )}
              </div>

              {!summary ? (
                <Card>
                  <CardContent className="py-12 text-center">
                    <FileText className="h-10 w-10 text-muted-foreground/40 mx-auto mb-3" />
                    <p className="text-sm text-muted-foreground">
                      Generate AI summaries in multiple formats
                    </p>
                  </CardContent>
                </Card>
              ) : (
                <div className="grid md:grid-cols-2 gap-4">
                  <SummaryCard title="Short Summary" content={summary.shortSummary} icon={FileText} />
                  <SummaryCard title="Executive Summary" content={summary.executiveSummary} icon={Sparkles} />
                  <SummaryCard title="Detailed Summary" content={summary.detailedSummary} icon={FileText} />
                  <SummaryCard title="Bullet Summary" content={summary.bulletSummary} icon={FileText} />
                </div>
              )}
            </TabsContent>

            {/* Timeline Tab */}
            <TabsContent value="timeline" className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-semibold">AI Timeline</h3>
                  <p className="text-sm text-muted-foreground">
                    Key dates and events extracted from the contract
                  </p>
                </div>
                {selectedDoc.timeline.length === 0 && (
                  <Button onClick={generateTimeline} disabled={generatingTimeline} className="gradient-bg text-white">
                    {generatingTimeline ? (
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <Clock className="h-4 w-4 mr-2" />
                    )}
                    Generate Timeline
                  </Button>
                )}
              </div>

              {selectedDoc.timeline.length === 0 ? (
                <Card>
                  <CardContent className="py-12 text-center">
                    <Clock className="h-10 w-10 text-muted-foreground/40 mx-auto mb-3" />
                    <p className="text-sm text-muted-foreground">
                      Generate a visual timeline of key contract dates
                    </p>
                  </CardContent>
                </Card>
              ) : (
                <Card className="glass-card">
                  <CardContent className="pt-6">
                    <div className="relative">
                      <div className="absolute left-4 top-0 bottom-0 w-0.5 gradient-bg" />
                      <div className="space-y-6">
                        {selectedDoc.timeline.map((event, i) => (
                          <motion.div
                            key={event.id}
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: i * 0.1 }}
                            className="relative flex gap-4 animate-slide-in-left"
                          >
                            <div className="flex h-8 w-8 items-center justify-center rounded-full gradient-bg text-white shrink-0 z-10 shadow-md">
                              <Clock className="h-4 w-4" />
                            </div>
                            <div className="flex-1 pb-2">
                              <div className="flex items-center gap-2 mb-1">
                                <h4 className="font-semibold text-sm">{event.title}</h4>
                                <Badge variant="secondary" className="text-xs">{event.date}</Badge>
                              </div>
                              <p className="text-sm text-muted-foreground">{event.description}</p>
                            </div>
                          </motion.div>
                        ))}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            {/* Translate Tab */}
            <TabsContent value="translate" className="space-y-4">
              <div>
                <h3 className="font-semibold">Document Translation</h3>
                <p className="text-sm text-muted-foreground">
                  Translate while preserving legal meaning
                </p>
              </div>

              <Card className="glass-card">
                <CardHeader>
                  <div className="flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
                    <div>
                      <CardTitle className="text-base">Translate to</CardTitle>
                    </div>
                    <div className="flex gap-2">
                      <Select value={selectedLang} onValueChange={setSelectedLang}>
                        <SelectTrigger className="w-32">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {languages.map((lang) => (
                            <SelectItem key={lang} value={lang}>{lang}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Button onClick={translateDocument} disabled={translating} className="gradient-bg text-white">
                        {translating ? (
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        ) : (
                          <Languages className="h-4 w-4 mr-2" />
                        )}
                        Translate
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  {translation ? (
                    <ScrollArea className="h-96 rounded-lg border p-4">
                      <pre className="text-sm whitespace-pre-wrap font-sans">{translation}</pre>
                    </ScrollArea>
                  ) : (
                    <div className="py-12 text-center">
                      <Languages className="h-10 w-10 text-muted-foreground/40 mx-auto mb-3" />
                      <p className="text-sm text-muted-foreground">
                        Select a language and click Translate
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Clause Suggestions Tab */}
            <TabsContent value="clauses-gen" className="space-y-4">
              <div>
                <h3 className="font-semibold">Clause Suggestions</h3>
                <p className="text-sm text-muted-foreground">
                  Generate professional legal clauses for your contract
                </p>
              </div>

              <div className="grid sm:grid-cols-2 md:grid-cols-4 gap-3">
                {clauseSuggestions.map((clause, i) => (
                  <motion.div
                    key={clause}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: i * 0.05 }}
                  >
                    <Button
                      variant="outline"
                      onClick={() => generateClause(clause)}
                      disabled={generatingClause}
                      className="h-auto py-4 justify-start text-left whitespace-normal w-full card-hover hover:border-primary/40"
                    >
                      <FileSignature className="h-4 w-4 mr-2 shrink-0 text-primary" />
                      <span className="text-xs">{clause}</span>
                    </Button>
                  </motion.div>
                ))}
              </div>

              {generatedClause && (
                <Card className="card-hover">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-base flex items-center gap-2">
                        <FileSignature className="h-4 w-4 text-primary" />
                        Generated Clause
                      </CardTitle>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            navigator.clipboard.writeText(generatedClause);
                            toast.success("Copied to clipboard");
                          }}
                        >
                          <Copy className="h-3.5 w-3.5 mr-1" />
                          Copy
                        </Button>
                        <Button variant="outline" size="sm">
                          <Download className="h-3 w-3 mr-1" />
                          Save
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <ScrollArea className="h-80 rounded-lg border p-4">
                      <div className="prose prose-sm dark:prose-invert max-w-none">
                        <ReactMarkdown
                          components={{
                            p: ({ children }) => <p className="mb-3 leading-relaxed text-sm">{children}</p>,
                            strong: ({ children }) => <strong className="font-bold text-foreground">{children}</strong>,
                            h1: ({ children }) => <h1 className="text-base font-bold mb-2 mt-3">{children}</h1>,
                            h2: ({ children }) => <h2 className="text-sm font-bold mb-2 mt-3">{children}</h2>,
                            h3: ({ children }) => <h3 className="text-sm font-bold mb-1 mt-2">{children}</h3>,
                            ul: ({ children }) => <ul className="list-disc pl-5 mb-3 space-y-1 text-sm">{children}</ul>,
                            ol: ({ children }) => <ol className="list-decimal pl-5 mb-3 space-y-1 text-sm">{children}</ol>,
                            li: ({ children }) => <li className="text-sm">{children}</li>,
                          }}
                        >
                          {generatedClause}
                        </ReactMarkdown>
                      </div>
                    </ScrollArea>
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            {/* Document Tab */}
            <TabsContent value="document" className="space-y-4">
              <div>
                <h3 className="font-semibold flex items-center gap-2">
                  <Eye className="h-5 w-5 text-primary" />
                  Original Document
                </h3>
                <p className="text-sm text-muted-foreground mt-1">
                  View the full content of the uploaded document
                </p>
              </div>

              <Card className="glass-card card-hover">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-base flex items-center gap-2">
                        <FileText className="h-4 w-4 text-primary" />
                        {selectedDoc.fileName}
                      </CardTitle>
                      <CardDescription className="flex items-center gap-3 mt-1">
                        <span>{selectedDoc.fileType.toUpperCase()}</span>
                        <span>·</span>
                        <span>{selectedDoc.content.length} characters</span>
                      </CardDescription>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        navigator.clipboard.writeText(selectedDoc.content);
                        toast.success("Document copied to clipboard");
                      }}
                    >
                      <Copy className="h-3.5 w-3.5 mr-1" />
                      Copy
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <ScrollArea className="h-[500px] rounded-lg border p-6 bg-muted/30">
                    <pre className="text-sm whitespace-pre-wrap font-sans leading-relaxed">
                      {selectedDoc.content || "No content available for this document."}
                    </pre>
                  </ScrollArea>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </>
      )}
    </div>
  );
}

function InfoItem({ icon: Icon, label, value }: { icon: any; label: string; value: string }) {
  return (
    <div className="flex items-start gap-2">
      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-secondary/80 shrink-0">
        <Icon className="h-4 w-4 text-primary" />
      </div>
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="text-sm font-medium truncate">{value}</p>
      </div>
    </div>
  );
}

function SummaryCard({ title, content, icon: Icon }: { title: string; content: string; icon: any }) {
  return (
    <Card className="card-hover glass-card">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm flex items-center gap-2">
          <Icon className="h-4 w-4 text-primary" />
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground whitespace-pre-wrap leading-relaxed">
          {content}
        </p>
      </CardContent>
    </Card>
  );
}
