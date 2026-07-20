"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  Loader2,
  Scale,
  Landmark,
  Gavel,
  FileText,
  Calendar,
  Link2,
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import { toast } from "sonner";

interface CaseLaw {
  id: string;
  title: string;
  court: string;
  summary: string;
  judgement: string;
  citation: string;
  category: string;
  date: string | null;
  relatedCases: string;
}

const categories = [
  { value: "contract_breach", label: "Contract Breach" },
  { value: "employment", label: "Employment" },
  { value: "ip", label: "Intellectual Property" },
  { value: "property", label: "Property" },
  { value: "corporate", label: "Corporate" },
  { value: "tax", label: "Tax" },
  { value: "labour", label: "Labour" },
  { value: "civil", label: "Civil" },
];

export function CasesView() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [cases, setCases] = useState<CaseLaw[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  useEffect(() => {
    loadCases();
  }, []);

  const loadCases = async () => {
    try {
      const res = await fetch("/api/cases");
      const data = await res.json();
      setCases(data.cases || []);
    } catch {}
  };

  const search = async () => {
    if (!query.trim()) {
      toast.error("Please enter a search query");
      return;
    }
    setLoading(true);
    setSearched(true);
    try {
      const res = await fetch("/api/cases", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query, category }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setCases(data.cases || []);
      toast.success(`Found ${data.cases.length} cases!`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Search failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div>
        <h1 className="text-2xl lg:text-3xl font-bold tracking-tight">Case Law Search</h1>
        <p className="text-muted-foreground mt-1">
          Search previous legal cases using AI across multiple practice areas
        </p>
      </div>

      {/* Search Bar */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && search()}
                placeholder="Search for legal cases... (e.g., breach of contract, employment termination)"
                className="pl-10 h-11"
              />
            </div>
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger className="w-full sm:w-48 h-11">
                <SelectValue placeholder="All categories" />
              </SelectTrigger>
              <SelectContent>
                {categories.map((cat) => (
                  <SelectItem key={cat.value} value={cat.value}>{cat.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button onClick={search} disabled={loading} className="h-11 gradient-bg text-white px-6">
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4 mr-2" />}
              Search
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Quick Categories */}
      {!searched && (
        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => (
            <Button
              key={cat.value}
              variant="outline"
              size="sm"
              onClick={() => {
                setCategory(cat.value);
                setQuery(cat.label);
              }}
              className="rounded-full"
            >
              {cat.label}
            </Button>
          ))}
        </div>
      )}

      {/* Results */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <Card key={i}>
              <CardContent className="p-4 animate-pulse">
                <div className="h-5 w-2/3 bg-muted rounded mb-2" />
                <div className="h-3 w-1/3 bg-muted rounded mb-4" />
                <div className="h-3 w-full bg-muted rounded mb-2" />
                <div className="h-3 w-3/4 bg-muted rounded" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : cases.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center">
            <Scale className="h-12 w-12 text-muted-foreground/40 mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">No cases found</h3>
            <p className="text-muted-foreground">
              Try searching with different keywords or categories
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              Showing {cases.length} cases
            </p>
          </div>
          <AnimatePresence>
            {cases.map((caseLaw, i) => (
              <motion.div
                key={caseLaw.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
              >
                <Card className="hover:shadow-md transition-shadow">
                  <CardHeader>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <CardTitle className="text-base flex items-start gap-2">
                          <Gavel className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                          <span>{caseLaw.title}</span>
                        </CardTitle>
                        <CardDescription className="flex items-center gap-3 mt-1 flex-wrap">
                          <span className="flex items-center gap-1">
                            <Landmark className="h-3 w-3" />
                            {caseLaw.court}
                          </span>
                          {caseLaw.date && (
                            <span className="flex items-center gap-1">
                              <Calendar className="h-3 w-3" />
                              {caseLaw.date}
                            </span>
                          )}
                          <Badge variant="secondary" className="text-xs">
                            {caseLaw.category.replace(/_/g, " ")}
                          </Badge>
                        </CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div>
                      <p className="text-xs font-semibold text-muted-foreground mb-1">SUMMARY</p>
                      <p className="text-sm">{caseLaw.summary}</p>
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 mb-1">JUDGEMENT</p>
                      <p className="text-sm">{caseLaw.judgement}</p>
                    </div>
                    <div className="flex items-center gap-4 pt-2 border-t border-border/40 flex-wrap">
                      {caseLaw.citation && (
                        <div className="flex items-center gap-1 text-xs text-muted-foreground">
                          <FileText className="h-3 w-3" />
                          <span className="font-mono">{caseLaw.citation}</span>
                        </div>
                      )}
                      {caseLaw.relatedCases && (
                        <div className="flex items-center gap-1 text-xs text-muted-foreground">
                          <Link2 className="h-3 w-3" />
                          <span>Related: {caseLaw.relatedCases}</span>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
