"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  History,
  Upload,
  MessageSquare,
  ShieldAlert,
  GitCompare,
  FileSignature,
  Search,
  Download,
  Loader2,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface HistoryItem {
  id: string;
  action: string;
  title: string;
  meta: string;
  createdAt: string;
}

const actionConfig: Record<string, { icon: any; color: string; label: string }> = {
  upload: { icon: Upload, color: "text-amber-500", label: "Upload" },
  chat: { icon: MessageSquare, color: "text-teal-500", label: "Chat" },
  risk_report: { icon: ShieldAlert, color: "text-red-500", label: "Risk Report" },
  comparison: { icon: GitCompare, color: "text-orange-500", label: "Comparison" },
  notice: { icon: FileSignature, color: "text-stone-500", label: "Notice" },
  search: { icon: Search, color: "text-emerald-500", label: "Search" },
  download: { icon: Download, color: "text-amber-600", label: "Download" },
};

export function HistoryView() {
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("");

  useEffect(() => {
    loadHistory();
  }, []);

  const loadHistory = async () => {
    try {
      const res = await fetch("/api/history");
      const data = await res.json();
      setHistory(data.history || []);
    } catch {
    } finally {
      setLoading(false);
    }
  };

  const filtered = history.filter(
    (h) =>
      h.title.toLowerCase().includes(filter.toLowerCase()) ||
      h.action.toLowerCase().includes(filter.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h1 className="text-2xl lg:text-3xl font-bold tracking-tight">History</h1>
        <p className="text-muted-foreground mt-1">
          Your activity log across all features
        </p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <CardTitle>Activity Log</CardTitle>
              <CardDescription>{history.length} total activities</CardDescription>
            </div>
            <Input
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="Search history..."
              className="sm:w-64"
            />
          </div>
        </CardHeader>
        <CardContent>
          {filtered.length === 0 ? (
            <div className="py-16 text-center">
              <History className="h-12 w-12 text-muted-foreground/40 mx-auto mb-4" />
              <p className="text-muted-foreground">
                {history.length === 0
                  ? "No activity yet. Start using LexAI to build your history."
                  : "No results match your search"}
              </p>
            </div>
          ) : (
            <div className="relative">
              <div className="absolute left-5 top-0 bottom-0 w-0.5 bg-border" />
              <div className="space-y-4">
                {filtered.map((item, i) => {
                  const config = actionConfig[item.action] || actionConfig.upload;
                  return (
                    <motion.div
                      key={item.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.03 }}
                      className="relative flex gap-4 items-start"
                    >
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-card border-2 border-border shrink-0 z-10">
                        <config.icon className={`h-4 w-4 ${config.color}`} />
                      </div>
                      <div className="flex-1 pb-4">
                        <div className="flex items-center gap-2 mb-1 flex-wrap">
                          <Badge variant="secondary" className="text-xs">
                            {config.label}
                          </Badge>
                          <span className="text-xs text-muted-foreground">
                            {new Date(item.createdAt).toLocaleString()}
                          </span>
                        </div>
                        <p className="text-sm font-medium">{item.title}</p>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
