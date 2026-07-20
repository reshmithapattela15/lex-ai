"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Languages,
  Loader2,
  Sparkles,
  FileText,
  ArrowRight,
  Download,
  Copy,
  CheckCircle2,
  AlertCircle,
  ChevronDown,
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
import { Skeleton } from "@/components/ui/skeleton";
import { useAppStore } from "@/lib/store";
import { toast } from "sonner";

const languages = [
  { code: "en", name: "English" },
  { code: "hi", name: "Hindi" },
  { code: "es", name: "Spanish" },
  { code: "fr", name: "French" },
  { code: "de", name: "German" },
  { code: "pt", name: "Portuguese" },
  { code: "ar", name: "Arabic" },
  { code: "zh", name: "Chinese" },
  { code: "ja", name: "Japanese" },
  { code: "ko", name: "Korean" },
  { code: "it", name: "Italian" },
  { code: "nl", name: "Dutch" },
];

interface KeyTerm {
  original: string;
  translated: string;
}

interface TranslationResult {
  translatedContent: string;
  keyTerms: KeyTerm[];
  sourceLanguage: string;
  targetLanguage: string;
}

export function TranslateView() {
  const { selectedDocumentId, setDashboardView } = useAppStore();
  const [documents, setDocuments] = useState<any[]>([]);
  const [selectedDoc, setSelectedDoc] = useState<string>("");
  const [sourceLang, setSourceLang] = useState<string>("en");
  const [targetLang, setTargetLang] = useState<string>("fr");
  const [loading, setLoading] = useState(true);
  const [translating, setTranslating] = useState(false);
  const [result, setResult] = useState<TranslationResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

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
      }
    } catch {
      toast.error("Failed to load documents");
    } finally {
      setLoading(false);
    }
  };

  const translate = async () => {
    if (!selectedDoc) {
      toast.error("Please select a document");
      return;
    }
    if (sourceLang === targetLang) {
      toast.error("Source and target languages must be different");
      return;
    }
    setTranslating(true);
    setResult(null);
    setError(null);
    try {
      const res = await fetch("/api/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          documentId: selectedDoc,
          sourceLanguage: sourceLang,
          targetLanguage: targetLang,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Translation failed");
      setResult(data);
      toast.success("Translation complete!");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Translation failed";
      setError(msg);
      toast.error(msg);
    } finally {
      setTranslating(false);
    }
  };

  const copyToClipboard = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(label);
      toast.success("Copied to clipboard!");
      setTimeout(() => setCopied(null), 2000);
    } catch {
      toast.error("Failed to copy");
    }
  };

  const downloadAsTxt = (content: string, filename: string) => {
    const blob = new Blob([content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Downloaded!");
  };

  const selectedDocument = documents.find((d) => d.id === selectedDoc);
  const sourceLangName = languages.find((l) => l.code === sourceLang)?.name || sourceLang;
  const targetLangName = languages.find((l) => l.code === targetLang)?.name || targetLang;

  if (loading) {
    return (
      <div className="space-y-6 max-w-6xl mx-auto">
        <div>
          <Skeleton className="h-8 w-64 mb-2" />
          <Skeleton className="h-5 w-96" />
        </div>
        <Skeleton className="h-48 w-full rounded-xl" />
      </div>
    );
  }

  if (documents.length === 0) {
    return (
      <div className="max-w-4xl mx-auto">
        <Card>
          <CardContent className="py-16 text-center">
            <Languages className="h-12 w-12 text-muted-foreground/40 mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">No documents to translate</h3>
            <p className="text-muted-foreground mb-4">
              Upload a document first to translate it into another language.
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
          <h1 className="text-2xl lg:text-3xl font-bold tracking-tight gradient-text">Document Translation</h1>
          <p className="text-muted-foreground mt-1">
            Translate legal documents while preserving legal terminology
          </p>
        </div>
        <Badge variant="outline" className="w-fit flex items-center gap-1.5">
          <Languages className="h-3.5 w-3.5" />
          {languages.length} Languages
        </Badge>
      </div>

      {/* Configuration Card */}
      <Card className="glass-card card-hover card-glow">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Languages className="h-5 w-5 text-primary" />
            Translation Settings
          </CardTitle>
          <CardDescription>Select a document and choose source and target languages</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {/* Document Selection */}
            <div className="space-y-2">
              <label className="text-sm font-medium">Document</label>
              <Select value={selectedDoc} onValueChange={setSelectedDoc}>
                <SelectTrigger className="glass-input">
                  <FileText className="h-4 w-4 mr-2 text-primary" />
                  <SelectValue placeholder="Select a document" />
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

            {/* Language Selection */}
            <div className="grid md:grid-cols-[1fr_auto_1fr] gap-4 items-end">
              <div className="space-y-2">
                <label className="text-sm font-medium">Source Language</label>
                <Select value={sourceLang} onValueChange={setSourceLang}>
                  <SelectTrigger className="glass-input">
                    <SelectValue placeholder="Source language" />
                  </SelectTrigger>
                  <SelectContent>
                    {languages.map((lang) => (
                      <SelectItem key={lang.code} value={lang.code} disabled={lang.code === targetLang}>
                        {lang.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center justify-center pb-2">
                <div className="flex h-10 w-10 items-center justify-center rounded-full gradient-bg shadow-lg shrink-0">
                  <ArrowRight className="h-5 w-5 text-white" />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Target Language</label>
                <Select value={targetLang} onValueChange={setTargetLang}>
                  <SelectTrigger className="glass-input">
                    <SelectValue placeholder="Target language" />
                  </SelectTrigger>
                  <SelectContent>
                    {languages.map((lang) => (
                      <SelectItem key={lang.code} value={lang.code} disabled={lang.code === sourceLang}>
                        {lang.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Translate Button */}
            <Button
              onClick={translate}
              disabled={translating || !selectedDoc || sourceLang === targetLang}
              className="w-full gradient-bg text-white"
            >
              {translating ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4 mr-2" />
              )}
              {translating ? "Translating..." : "Translate Document"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Loading State */}
      <AnimatePresence>
        {translating && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
          >
            <Card className="glass-card">
              <CardContent className="py-12">
                <div className="flex flex-col items-center gap-4">
                  <div className="relative">
                    <Loader2 className="h-10 w-10 animate-spin text-primary" />
                    <Languages className="h-5 w-5 text-primary absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
                  </div>
                  <div className="text-center">
                    <p className="font-semibold">Translating your document</p>
                    <p className="text-sm text-muted-foreground mt-1">
                      {sourceLangName} → {targetLangName} — preserving legal terminology...
                    </p>
                  </div>
                </div>
                <div className="mt-6 space-y-3">
                  <div className="grid md:grid-cols-2 gap-4">
                    <Skeleton className="h-64 w-full rounded-xl" />
                    <Skeleton className="h-64 w-full rounded-xl" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Error State */}
      <AnimatePresence>
        {error && !translating && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
          >
            <Card className="border-red-500/30 bg-red-500/5">
              <CardContent className="py-8 text-center">
                <AlertCircle className="h-10 w-10 text-red-500 mx-auto mb-3" />
                <p className="font-semibold text-red-700 dark:text-red-400">Translation Failed</p>
                <p className="text-sm text-muted-foreground mt-1">{error}</p>
                <Button
                  variant="outline"
                  className="mt-4"
                  onClick={translate}
                >
                  Try Again
                </Button>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Results */}
      <AnimatePresence>
        {result && !translating && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="space-y-4"
          >
            {/* Side-by-Side View */}
            <Card className="glass-card card-hover">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-lg flex items-center gap-2">
                      <FileText className="h-5 w-5 text-primary" />
                      Side-by-Side Translation
                    </CardTitle>
                    <CardDescription className="mt-1">
                      {result.sourceLanguage} → {result.targetLanguage}
                    </CardDescription>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => copyToClipboard(result.translatedContent, "translated")}
                    >
                      {copied === "translated" ? (
                        <CheckCircle2 className="h-3.5 w-3.5 mr-1 text-emerald-500" />
                      ) : (
                        <Copy className="h-3.5 w-3.5 mr-1" />
                      )}
                      Copy
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        downloadAsTxt(
                          result.translatedContent,
                          `${selectedDocument?.title || "document"}_${targetLang}.txt`
                        )
                      }
                    >
                      <Download className="h-3.5 w-3.5 mr-1" />
                      Download
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid md:grid-cols-2 gap-4">
                  {/* Original Text */}
                  <div className="glass-card rounded-xl p-4 max-h-96 overflow-y-auto scrollbar-thin">
                    <div className="flex items-center gap-2 mb-3 pb-3 border-b border-border/40">
                      <Badge variant="outline" className="text-xs">
                        {result.sourceLanguage}
                      </Badge>
                      <span className="text-sm font-medium">Original</span>
                    </div>
                    <div className="text-sm leading-relaxed whitespace-pre-wrap">
                      {selectedDocument?.content || "Document content not available"}
                    </div>
                  </div>
                  {/* Translated Text */}
                  <div className="glass-card rounded-xl p-4 max-h-96 overflow-y-auto scrollbar-thin">
                    <div className="flex items-center gap-2 mb-3 pb-3 border-b border-border/40">
                      <Badge className="gradient-bg text-white text-xs">
                        {result.targetLanguage}
                      </Badge>
                      <span className="text-sm font-medium">Translated</span>
                    </div>
                    <div className="text-sm leading-relaxed whitespace-pre-wrap">
                      {result.translatedContent}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Key Terms Section */}
            {result.keyTerms && result.keyTerms.length > 0 && (
              <Card className="glass-card card-hover animate-scale-in">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Sparkles className="h-5 w-5 text-primary" />
                    Key Legal Terms
                  </CardTitle>
                  <CardDescription>
                    How key legal terminology was translated
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="rounded-xl border overflow-hidden">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="bg-primary/5 border-b">
                          <th className="text-left py-3 px-4 font-semibold">
                            {result.sourceLanguage} Term
                          </th>
                          <th className="text-center py-3 px-2 w-10"></th>
                          <th className="text-left py-3 px-4 font-semibold">
                            {result.targetLanguage} Translation
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {result.keyTerms.map((term, i) => (
                          <motion.tr
                            key={i}
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: i * 0.05 }}
                            className={`border-b last:border-0 ${
                              i % 2 === 0 ? "bg-muted/30" : "bg-background"
                            }`}
                          >
                            <td className="py-3 px-4 font-medium">{term.original}</td>
                            <td className="py-3 px-2 text-center">
                              <ArrowRight className="h-3.5 w-3.5 text-primary mx-auto" />
                            </td>
                            <td className="py-3 px-4 text-primary font-medium">{term.translated}</td>
                          </motion.tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
