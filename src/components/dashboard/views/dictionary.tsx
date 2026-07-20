"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  BookOpen,
  Loader2,
  ArrowRight,
  Tag,
  Lightbulb,
  Clock,
  FileText,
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
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { toast } from "sonner";

interface DictEntry {
  term: string;
  definition: string;
  example: string;
  relatedTerms: string[];
  category: string;
}

interface RecentLookup {
  id: string;
  term: string;
  category: string;
  lookedUpAt: string;
}

const popularTerms = [
  "Force Majeure",
  "Indemnification",
  "Severability",
  "Arbitration",
  "Breach of Contract",
  "Due Diligence",
  "Liability",
  "Jurisdiction",
  "Intellectual Property",
  "Non-Disclosure Agreement",
  "Fiduciary Duty",
  "Liquidated Damages",
  "Pro Rata",
  "Without Prejudice",
  "Governing Law",
  "Warranty",
  "Termination Clause",
  "Confidentiality",
  "Assignment",
  "Waiver",
];

const categoryColors: Record<string, string> = {
  "Contract Law": "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300",
  "Corporate Law": "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300",
  "IP Law": "bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300",
  "Employment Law": "bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300",
  "Property Law": "bg-orange-100 text-orange-800 dark:bg-orange-900/40 dark:text-orange-300",
  "Tort Law": "bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300",
  "Criminal Law": "bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300",
  "Tax Law": "bg-teal-100 text-teal-800 dark:bg-teal-900/40 dark:text-teal-300",
  "Civil Procedure": "bg-cyan-100 text-cyan-800 dark:bg-cyan-900/40 dark:text-cyan-300",
  "Family Law": "bg-pink-100 text-pink-800 dark:bg-pink-900/40 dark:text-pink-300",
};

export function DictionaryView() {
  const [query, setQuery] = useState("");
  const [entry, setEntry] = useState<DictEntry | null>(null);
  const [loading, setLoading] = useState(false);
  const [recentLookups, setRecentLookups] = useState<RecentLookup[]>([]);

  useEffect(() => {
    loadRecentLookups();
  }, []);

  const loadRecentLookups = async () => {
    try {
      const res = await fetch("/api/dictionary");
      const data = await res.json();
      setRecentLookups(data.lookups || []);
    } catch {
      // silently fail
    }
  };

  const lookupTerm = async (term: string) => {
    if (!term.trim()) {
      toast.error("Please enter a legal term to look up");
      return;
    }
    setLoading(true);
    setQuery(term);
    try {
      const res = await fetch("/api/dictionary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ term: term.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setEntry(data.entry);
      // Refresh recent lookups
      loadRecentLookups();
      toast.success(`Definition found for "${data.entry.term}"`);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Lookup failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = () => {
    lookupTerm(query);
  };

  const formatTime = (date: string) => {
    const diff = Date.now() - new Date(date).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return "just now";
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    return `${days}d ago`;
  };

  const getCategoryColor = (category: string) => {
    return categoryColors[category] || "bg-stone-100 text-stone-800 dark:bg-stone-800/40 dark:text-stone-300";
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-2xl lg:text-3xl font-bold tracking-tight flex items-center gap-2">
          <BookOpen className="h-7 w-7 text-primary" />
          Legal Dictionary
        </h1>
        <p className="text-muted-foreground mt-1">
          Look up legal terms and get AI-powered plain-English explanations
        </p>
      </div>

      {/* Search Bar */}
      <Card className="glass-card">
        <CardContent className="p-6">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                placeholder="Search for a legal term... (e.g., Force Majeure, Indemnification)"
                className="pl-10 h-12 text-base"
              />
            </div>
            <Button
              onClick={handleSearch}
              disabled={loading}
              className="h-12 gradient-bg text-white px-8 text-base font-medium"
            >
              {loading ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <>
                  <Search className="h-4 w-4 mr-2" />
                  Look Up
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Popular Terms + Results */}
        <div className="lg:col-span-2 space-y-6">
          {/* Popular Terms */}
          {!entry && !loading && (
            <Card className="card-hover">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Lightbulb className="h-5 w-5 text-amber-500" />
                  Popular Terms
                </CardTitle>
                <CardDescription>
                  Click any term to get an instant AI-powered explanation
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {popularTerms.map((term) => (
                    <button
                      key={term}
                      onClick={() => lookupTerm(term)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-border/60 bg-background px-3 py-1.5 text-sm font-medium text-foreground transition-all hover:border-primary/50 hover:bg-primary/5 hover:text-primary hover:shadow-sm active:scale-95"
                    >
                      {term}
                      <ChevronRight className="h-3 w-3 opacity-40" />
                    </button>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Loading State */}
          {loading && (
            <Card>
              <CardContent className="p-8">
                <div className="flex flex-col items-center gap-4">
                  <div className="h-16 w-16 rounded-2xl gradient-bg flex items-center justify-center animate-pulse">
                    <BookOpen className="h-8 w-8 text-white" />
                  </div>
                  <div className="text-center space-y-2">
                    <h3 className="text-lg font-semibold">Looking up &ldquo;{query}&rdquo;</h3>
                    <p className="text-sm text-muted-foreground">
                      Our AI is researching the definition...
                    </p>
                  </div>
                  <div className="w-full max-w-sm space-y-2">
                    <div className="h-3 w-full bg-muted rounded animate-pulse" />
                    <div className="h-3 w-3/4 bg-muted rounded animate-pulse" />
                    <div className="h-3 w-1/2 bg-muted rounded animate-pulse" />
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Term Detail Card */}
          <AnimatePresence mode="wait">
            {entry && !loading && (
              <motion.div
                key={entry.term}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.3, ease: "easeOut" }}
                className="animate-scale-in"
              >
                <Card className="card-hover card-glow overflow-hidden">
                  {/* Term Header */}
                  <CardHeader className="pb-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <CardTitle className="text-2xl lg:text-3xl font-bold">
                          {entry.term}
                        </CardTitle>
                        <Badge
                          className={`${getCategoryColor(entry.category)} border-0 font-medium`}
                        >
                          {entry.category}
                        </Badge>
                      </div>
                      <div className="h-12 w-12 rounded-xl gradient-bg flex items-center justify-center shrink-0">
                        <BookOpen className="h-6 w-6 text-white" />
                      </div>
                    </div>
                  </CardHeader>

                  <CardContent className="space-y-6">
                    {/* Definition */}
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <div className="h-6 w-6 rounded-md bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center">
                          <Lightbulb className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                        </div>
                        <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
                          Plain English Definition
                        </h4>
                      </div>
                      <p className="text-base leading-relaxed pl-8">
                        {entry.definition}
                      </p>
                    </div>

                    {/* Example Usage */}
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <div className="h-6 w-6 rounded-md bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center">
                          <FileText className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                        </div>
                        <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
                          Example Usage in a Contract
                        </h4>
                      </div>
                      <div className="pl-8">
                        <div className="rounded-lg border border-border/60 bg-muted/30 p-4 text-sm leading-relaxed italic">
                          &ldquo;{entry.example}&rdquo;
                        </div>
                      </div>
                    </div>

                    {/* Related Terms */}
                    {entry.relatedTerms.length > 0 && (
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <div className="h-6 w-6 rounded-md bg-primary/10 flex items-center justify-center">
                            <Tag className="h-3.5 w-3.5 text-primary" />
                          </div>
                          <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
                            Related Terms
                          </h4>
                        </div>
                        <div className="flex flex-wrap gap-2 pl-8">
                          {entry.relatedTerms.map((related) => (
                            <button
                              key={related}
                              onClick={() => lookupTerm(related)}
                              className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/5 px-3 py-1.5 text-sm font-medium text-primary transition-all hover:bg-primary/10 hover:border-primary/40 hover:shadow-sm active:scale-95"
                            >
                              <ArrowRight className="h-3 w-3" />
                              {related}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Empty State - no search yet */}
          {!entry && !loading && (
            <Card className="border-dashed">
              <CardContent className="py-12 text-center">
                <BookOpen className="h-12 w-12 text-muted-foreground/40 mx-auto mb-4" />
                <h3 className="text-lg font-semibold mb-2">
                  Search for a legal term
                </h3>
                <p className="text-muted-foreground max-w-md mx-auto">
                  Enter a legal term above or click one of the popular terms to get
                  an AI-powered plain-English explanation with examples and related
                  terms.
                </p>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Right Column - Recent Lookups */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Clock className="h-5 w-5 text-primary" />
                Recent Lookups
              </CardTitle>
            </CardHeader>
            <CardContent>
              {recentLookups.length === 0 ? (
                <div className="py-6 text-center">
                  <Clock className="h-8 w-8 text-muted-foreground/30 mx-auto mb-2" />
                  <p className="text-xs text-muted-foreground">
                    No recent lookups yet
                  </p>
                </div>
              ) : (
                <ScrollArea className="max-h-96">
                  <div className="space-y-1">
                    {recentLookups.map((lookup) => (
                      <button
                        key={lookup.id}
                        onClick={() => lookupTerm(lookup.term)}
                        className="flex items-center gap-3 w-full rounded-lg px-3 py-2.5 text-left transition-all hover:bg-accent/50 group"
                      >
                        <BookOpen className="h-4 w-4 text-muted-foreground shrink-0 group-hover:text-primary" />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate group-hover:text-primary transition-colors">
                            {lookup.term}
                          </p>
                          {lookup.category && (
                            <p className="text-xs text-muted-foreground">
                              {lookup.category}
                            </p>
                          )}
                        </div>
                        <span className="text-xs text-muted-foreground shrink-0">
                          {formatTime(lookup.lookedUpAt)}
                        </span>
                      </button>
                    ))}
                  </div>
                </ScrollArea>
              )}
            </CardContent>
          </Card>

          {/* Quick Tips Card */}
          <Card className="bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-950/20 dark:to-orange-950/20 border-amber-200/50 dark:border-amber-800/30">
            <CardContent className="p-5">
              <div className="flex items-start gap-3">
                <div className="h-10 w-10 rounded-xl bg-amber-100 dark:bg-amber-900/40 flex items-center justify-center shrink-0">
                  <Lightbulb className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                </div>
                <div className="space-y-1">
                  <h4 className="text-sm font-semibold text-amber-900 dark:text-amber-200">
                    Pro Tip
                  </h4>
                  <p className="text-xs text-amber-700 dark:text-amber-400 leading-relaxed">
                    Click on related terms in a definition to quickly navigate
                    between connected legal concepts and build your understanding.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Categories Reference */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
                Legal Categories
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-1.5">
                {Object.entries(categoryColors).map(([category, colorClass]) => (
                  <Badge
                    key={category}
                    variant="secondary"
                    className={`${colorClass} border-0 text-xs`}
                  >
                    {category}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
