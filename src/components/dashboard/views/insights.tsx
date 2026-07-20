"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  TrendingUp,
  FileText,
  ShieldAlert,
  MessageSquare,
  Search,
  FileSignature,
  GitCompare,
  Loader2,
  Sparkles,
  Info,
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
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip as RechartsTooltip,
  CartesianGrid,
  LineChart,
  Line,
  Legend,
} from "recharts";

const COLORS = ["#8b4513", "#10b981", "#f59e0b", "#ef4444", "#7c2d12", "#d97706"];

const periods = [
  { value: "7d", label: "7 Days" },
  { value: "30d", label: "30 Days" },
  { value: "90d", label: "90 Days" },
];

export function InsightsView() {
  const [insights, setInsights] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState("30d");

  useEffect(() => {
    loadInsights();
  }, []);

  const loadInsights = async () => {
    try {
      const res = await fetch("/api/insights");
      const data = await res.json();
      setInsights(data.insights);
    } catch {
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!insights || insights.totals.documents === 0) {
    return (
      <div className="max-w-4xl mx-auto">
        <Card>
          <CardContent className="py-16 text-center">
            <TrendingUp className="h-12 w-12 text-muted-foreground/40 mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">No data yet</h3>
            <p className="text-muted-foreground">
              Upload documents and use AI features to see insights here
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const statCards = [
    { label: "Documents", value: insights.totals.documents, icon: FileText, color: "from-amber-500 to-orange-500", tooltip: "Total uploaded documents" },
    { label: "Risks Found", value: insights.totals.risks, icon: ShieldAlert, color: "from-red-500 to-rose-500", tooltip: "Total risks detected across documents" },
    { label: "AI Chats", value: insights.totals.chats, icon: MessageSquare, color: "from-teal-500 to-emerald-500", tooltip: "Number of AI chat conversations" },
    { label: "Case Searches", value: insights.totals.cases, icon: Search, color: "from-amber-500 to-yellow-500", tooltip: "Legal case searches performed" },
    { label: "Notices", value: insights.totals.notices, icon: FileSignature, color: "from-stone-500 to-amber-500", tooltip: "Legal notices generated" },
    { label: "Comparisons", value: insights.totals.comparisons, icon: GitCompare, color: "from-orange-500 to-red-500", tooltip: "Contract comparisons done" },
  ];

  return (
    <TooltipProvider>
      <div className="space-y-6 max-w-7xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl lg:text-3xl font-bold tracking-tight gradient-text">AI Insights</h1>
            <p className="text-muted-foreground mt-1">
              Analytics and statistics from your legal document activities
            </p>
          </div>
          {/* Period selector */}
          <div className="flex gap-1 p-1 rounded-lg bg-muted/50">
            {periods.map((p) => (
              <Button
                key={p.value}
                variant={period === p.value ? "default" : "ghost"}
                size="sm"
                onClick={() => setPeriod(p.value)}
                className={`text-xs ${period === p.value ? "gradient-bg text-white shadow-sm" : ""}`}
              >
                {p.label}
              </Button>
            ))}
          </div>
        </div>

        {/* Stat Cards with card-hover and tooltips */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {statCards.map((stat, i) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="animate-scale-in"
            >
              <Card className="relative overflow-hidden card-hover">
                <div className={`absolute top-0 right-0 h-16 w-16 rounded-full bg-gradient-to-br ${stat.color} opacity-10 blur-2xl`} />
                <CardContent className="p-4">
                  <div className="flex items-center justify-between mb-2">
                    <div className={`flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br ${stat.color} text-white shadow-md`}>
                      <stat.icon className="h-4 w-4" />
                    </div>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Info className="h-3.5 w-3.5 text-muted-foreground/50 cursor-help" />
                      </TooltipTrigger>
                      <TooltipContent>
                        <p className="text-xs">{stat.tooltip}</p>
                      </TooltipContent>
                    </Tooltip>
                  </div>
                  <div className="text-2xl font-bold">{stat.value}</div>
                  <p className="text-xs text-muted-foreground">{stat.label}</p>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* Charts with glass-card effect */}
        <div className="grid lg:grid-cols-2 gap-4">
          {/* Risk Types */}
          <Card className="glass-card">
            <CardHeader>
              <CardTitle>Most Common Risks</CardTitle>
              <CardDescription>Risk types found across documents</CardDescription>
            </CardHeader>
            <CardContent>
              {insights.riskTypes.length > 0 ? (
                <ResponsiveContainer width="100%" height={250}>
                  <BarChart data={insights.riskTypes} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border/40" />
                    <XAxis type="number" tick={{ fontSize: 11 }} allowDecimals={false} />
                    <YAxis type="category" dataKey="name" tick={{ fontSize: 10 }} width={100} />
                    <RechartsTooltip
                      contentStyle={{
                        backgroundColor: "var(--popover)",
                        border: "1px solid var(--border)",
                        borderRadius: "12px",
                        fontSize: "12px",
                      }}
                    />
                    <Bar dataKey="count" fill="#ef4444" radius={[0, 6, 6, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="py-12 text-center text-sm text-muted-foreground">
                  No risks detected yet
                </div>
              )}
            </CardContent>
          </Card>

          {/* Document Types */}
          <Card className="glass-card">
            <CardHeader>
              <CardTitle>Document Types</CardTitle>
              <CardDescription>Distribution by contract type</CardDescription>
            </CardHeader>
            <CardContent>
              {insights.docTypes.length > 0 ? (
                <ResponsiveContainer width="100%" height={250}>
                  <PieChart>
                    <Pie
                      data={insights.docTypes}
                      cx="50%"
                      cy="50%"
                      outerRadius={80}
                      dataKey="count"
                      label={({ name, percent }) => `${name} ${((percent || 0) * 100).toFixed(0)}%`}
                      labelLine={false}
                      style={{ fontSize: "10px" }}
                    >
                      {insights.docTypes.map((_: any, index: number) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <RechartsTooltip
                      contentStyle={{
                        backgroundColor: "var(--popover)",
                        border: "1px solid var(--border)",
                        borderRadius: "12px",
                        fontSize: "12px",
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="py-12 text-center text-sm text-muted-foreground">
                  No documents analyzed yet
                </div>
              )}
            </CardContent>
          </Card>

          {/* Severity Distribution */}
          <Card className="glass-card">
            <CardHeader>
              <CardTitle>Risk Severity</CardTitle>
              <CardDescription>Distribution by severity level</CardDescription>
            </CardHeader>
            <CardContent>
              {insights.severityCount.length > 0 ? (
                <ResponsiveContainer width="100%" height={250}>
                  <BarChart data={insights.severityCount}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border/40" />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                    <RechartsTooltip
                      contentStyle={{
                        backgroundColor: "var(--popover)",
                        border: "1px solid var(--border)",
                        borderRadius: "12px",
                        fontSize: "12px",
                      }}
                    />
                    <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                      {insights.severityCount.map((_: any, index: number) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="py-12 text-center text-sm text-muted-foreground">
                  No risk data available
                </div>
              )}
            </CardContent>
          </Card>

          {/* Monthly Trend */}
          <Card className="glass-card">
            <CardHeader>
              <CardTitle>Document Upload Trend</CardTitle>
              <CardDescription>Documents uploaded over time</CardDescription>
            </CardHeader>
            <CardContent>
              {insights.monthlyData.length > 0 ? (
                <ResponsiveContainer width="100%" height={250}>
                  <LineChart data={insights.monthlyData}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border/40" />
                    <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                    <RechartsTooltip
                      contentStyle={{
                        backgroundColor: "var(--popover)",
                        border: "1px solid var(--border)",
                        borderRadius: "12px",
                        fontSize: "12px",
                      }}
                    />
                    <defs>
                      <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#8b4513" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#8b4513" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <Line
                      type="monotone"
                      dataKey="count"
                      stroke="#8b4513"
                      strokeWidth={2.5}
                      dot={{ fill: "#8b4513", r: 4, strokeWidth: 2, stroke: "#fff" }}
                      activeDot={{ r: 6, stroke: "#8b4513", strokeWidth: 2 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="py-12 text-center text-sm text-muted-foreground">
                  Not enough data for trends
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Key Metrics */}
        <Card className="card-hover">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-primary" />
              Key Metrics
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid sm:grid-cols-2 md:grid-cols-4 gap-4">
              <div className="p-4 rounded-xl bg-muted/50 card-hover">
                <p className="text-xs text-muted-foreground mb-1">Avg Risks per Document</p>
                <p className="text-2xl font-bold gradient-text">{insights.avgRiskPerDoc}</p>
              </div>
              <div className="p-4 rounded-xl bg-muted/50 card-hover">
                <p className="text-xs text-muted-foreground mb-1">Total Documents</p>
                <p className="text-2xl font-bold gradient-text">{insights.totals.documents}</p>
              </div>
              <div className="p-4 rounded-xl bg-muted/50 card-hover">
                <p className="text-xs text-muted-foreground mb-1">Total Risks</p>
                <p className="text-2xl font-bold gradient-text">{insights.totals.risks}</p>
              </div>
              <div className="p-4 rounded-xl bg-muted/50 card-hover">
                <p className="text-xs text-muted-foreground mb-1">AI Interactions</p>
                <p className="text-2xl font-bold gradient-text">
                  {insights.totals.chats + insights.totals.cases + insights.totals.notices}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </TooltipProvider>
  );
}
