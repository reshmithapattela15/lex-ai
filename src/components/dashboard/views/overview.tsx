"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  FileText,
  ShieldCheck,
  ShieldAlert,
  MessageSquare,
  Clock,
  ArrowUpRight,
  FileWarning,
  CheckCircle2,
  Upload as UploadIcon,
  GitCompare,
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
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
} from "recharts";
import { useAppStore } from "@/lib/store";

const stats = [
  {
    label: "Total Documents",
    value: 24,
    change: "+12%",
    icon: FileText,
    color: "from-amber-500 to-orange-500",
  },
  {
    label: "Contracts Reviewed",
    value: 18,
    change: "+8%",
    icon: ShieldCheck,
    color: "from-emerald-500 to-green-500",
  },
  {
    label: "Risks Found",
    value: 47,
    change: "+23%",
    icon: ShieldAlert,
    color: "from-red-500 to-rose-500",
  },
  {
    label: "AI Chats",
    value: 156,
    change: "+45%",
    icon: MessageSquare,
    color: "from-teal-500 to-emerald-500",
  },
  {
    label: "Time Saved",
    value: 32,
    suffix: "h",
    change: "+15%",
    icon: Clock,
    color: "from-amber-500 to-yellow-500",
  },
];

const activityData = [
  { name: "Mon", docs: 4, risks: 8, chats: 12 },
  { name: "Tue", docs: 6, risks: 12, chats: 18 },
  { name: "Wed", docs: 3, risks: 6, chats: 9 },
  { name: "Thu", docs: 8, risks: 15, chats: 22 },
  { name: "Fri", docs: 5, risks: 9, chats: 16 },
  { name: "Sat", docs: 2, risks: 3, chats: 7 },
  { name: "Sun", docs: 4, risks: 7, chats: 11 },
];

const riskDistribution = [
  { name: "Low", value: 28, color: "#10b981" },
  { name: "Medium", value: 12, color: "#f59e0b" },
  { name: "High", value: 5, color: "#ef4444" },
  { name: "Critical", value: 2, color: "#7c2d12" },
];

const documentTypes = [
  { name: "NDA", count: 8 },
  { name: "Employment", count: 5 },
  { name: "Service", count: 4 },
  { name: "Lease", count: 3 },
  { name: "Partnership", count: 2 },
  { name: "Others", count: 2 },
];

const recentActivity = [
  {
    type: "upload",
    title: "NDA_Agreement.pdf",
    desc: "Uploaded and analyzed",
    time: "2 minutes ago",
    icon: UploadIcon,
    color: "text-amber-500",
  },
  {
    type: "risk",
    title: "High risk detected",
    desc: "Service_Agreement.docx - Unlimited liability",
    time: "1 hour ago",
    icon: FileWarning,
    color: "text-red-500",
  },
  {
    type: "review",
    title: "Contract review complete",
    desc: "Employment_Contract.pdf - 12 clauses explained",
    time: "3 hours ago",
    icon: CheckCircle2,
    color: "text-emerald-500",
  },
  {
    type: "comparison",
    title: "Contracts compared",
    desc: "Vendor_Agreement_v1 vs v2",
    time: "5 hours ago",
    icon: GitCompare,
    color: "text-amber-500",
  },
  {
    type: "chat",
    title: "AI Chat started",
    desc: "Asked about payment terms in Lease.pdf",
    time: "Yesterday",
    icon: MessageSquare,
    color: "text-teal-500",
  },
];

const recentUploads = [
  { name: "NDA_Agreement.pdf", type: "NDA", size: "245 KB", risk: "Low", date: "2m ago" },
  { name: "Service_Agreement.docx", type: "Service", size: "180 KB", risk: "High", date: "1h ago" },
  { name: "Employment_Contract.pdf", type: "Employment", size: "320 KB", risk: "Medium", date: "3h ago" },
  { name: "Vendor_Terms.txt", type: "Terms", size: "45 KB", risk: "Low", date: "5h ago" },
];

export function OverviewView() {
  const { setDashboardView } = useAppStore();
  const [animatedStats, setAnimatedStats] = useState<Record<string, number>>({});

  useEffect(() => {
    const targets: Record<string, number> = {};
    stats.forEach((s) => {
      targets[s.label] = s.value as number;
    });

    const duration = 1000;
    const steps = 30;
    const interval = duration / steps;
    let currentStep = 0;

    const timer = setInterval(() => {
      currentStep++;
      const progress = currentStep / steps;
      const eased = 1 - Math.pow(1 - progress, 3);
      const newStats: Record<string, number> = {};
      Object.entries(targets).forEach(([key, target]) => {
        newStats[key] = Math.round(target * eased);
      });
      setAnimatedStats(newStats);
      if (currentStep >= steps) clearInterval(timer);
    }, interval);

    return () => clearInterval(timer);
  }, []);

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold tracking-tight">
            Welcome back 👋
          </h1>
          <p className="text-muted-foreground mt-1">
            Here&apos;s what&apos;s happening with your legal documents today.
          </p>
        </div>
        <Button
          onClick={() => setDashboardView("upload")}
          className="gradient-bg text-white hover:opacity-90 shadow-lg"
        >
          <UploadIcon className="h-4 w-4 mr-2" />
          Upload Document
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        {stats.map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
          >
            <Card className="relative overflow-hidden hover:shadow-lg transition-shadow">
              <div
                className={`absolute top-0 right-0 h-20 w-20 rounded-full bg-gradient-to-br ${stat.color} opacity-10 blur-2xl`}
              />
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${stat.color} text-white shadow-md`}
                  >
                    <stat.icon className="h-5 w-5" />
                  </div>
                  <Badge variant="secondary" className="text-emerald-600 gap-1">
                    <ArrowUpRight className="h-3 w-3" />
                    {stat.change}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {animatedStats[stat.label] ?? 0}
                  {stat.suffix}
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  {stat.label}
                </p>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid lg:grid-cols-3 gap-4">
        {/* Activity Chart */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Weekly Activity</CardTitle>
                <CardDescription>
                  Documents, risks and chats over the past week
                </CardDescription>
              </div>
              <Badge variant="secondary" className="gap-1">
                <Activity className="h-3 w-3" />
                Live
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={280}>
              <AreaChart data={activityData}>
                <defs>
                  <linearGradient id="colorDocs" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8b4513" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#8b4513" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="colorRisks" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="colorChats" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border/40" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "var(--popover)",
                    border: "1px solid var(--border)",
                    borderRadius: "12px",
                    fontSize: "12px",
                  }}
                />
                <Area type="monotone" dataKey="docs" stroke="#8b4513" fillOpacity={1} fill="url(#colorDocs)" strokeWidth={2} name="Documents" />
                <Area type="monotone" dataKey="risks" stroke="#ef4444" fillOpacity={1} fill="url(#colorRisks)" strokeWidth={2} name="Risks" />
                <Area type="monotone" dataKey="chats" stroke="#10b981" fillOpacity={1} fill="url(#colorChats)" strokeWidth={2} name="Chats" />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Risk Distribution */}
        <Card>
          <CardHeader>
            <CardTitle>Risk Distribution</CardTitle>
            <CardDescription>By severity level</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie
                  data={riskDistribution}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={80}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {riskDistribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: "var(--popover)",
                    border: "1px solid var(--border)",
                    borderRadius: "12px",
                    fontSize: "12px",
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="grid grid-cols-2 gap-2 mt-2">
              {riskDistribution.map((risk) => (
                <div key={risk.name} className="flex items-center gap-2">
                  <div className="h-3 w-3 rounded-full" style={{ backgroundColor: risk.color }} />
                  <span className="text-xs text-muted-foreground">
                    {risk.name}: {risk.value}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Bottom row */}
      <div className="grid lg:grid-cols-3 gap-4">
        {/* Recent Activity */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Recent Activity</CardTitle>
              <Button variant="ghost" size="sm" onClick={() => setDashboardView("history")} className="text-primary">
                View all
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 max-h-80 overflow-y-auto scrollbar-thin">
              {recentActivity.map((activity, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className="flex items-start gap-3 p-3 rounded-xl hover:bg-accent/50 transition-colors cursor-pointer"
                >
                  <div className={`flex h-9 w-9 items-center justify-center rounded-lg bg-secondary shrink-0 ${activity.color}`}>
                    <activity.icon className="h-4 w-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-medium truncate">{activity.title}</p>
                      <span className="text-xs text-muted-foreground shrink-0">{activity.time}</span>
                    </div>
                    <p className="text-xs text-muted-foreground truncate">{activity.desc}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Document Types */}
        <Card>
          <CardHeader>
            <CardTitle>Document Types</CardTitle>
            <CardDescription>By category</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={documentTypes} layout="vertical">
                <XAxis type="number" hide />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 11 }} width={80} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "var(--popover)",
                    border: "1px solid var(--border)",
                    borderRadius: "12px",
                    fontSize: "12px",
                  }}
                />
                <Bar dataKey="count" fill="#8b4513" radius={[0, 6, 6, 0]} name="Documents" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Recent Uploads Table */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Recent Uploads</CardTitle>
              <CardDescription>Your latest documents</CardDescription>
            </div>
            <Button variant="outline" size="sm" onClick={() => setDashboardView("upload")}>
              Upload more
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border/40">
                  <th className="text-left text-xs font-medium text-muted-foreground pb-3 pr-4">Document</th>
                  <th className="text-left text-xs font-medium text-muted-foreground pb-3 pr-4 hidden sm:table-cell">Type</th>
                  <th className="text-left text-xs font-medium text-muted-foreground pb-3 pr-4 hidden md:table-cell">Size</th>
                  <th className="text-left text-xs font-medium text-muted-foreground pb-3 pr-4">Risk</th>
                  <th className="text-right text-xs font-medium text-muted-foreground pb-3">Date</th>
                </tr>
              </thead>
              <tbody>
                {recentUploads.map((doc, i) => (
                  <tr
                    key={i}
                    className="border-b border-border/20 hover:bg-accent/30 transition-colors cursor-pointer"
                    onClick={() => setDashboardView("review")}
                  >
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-2">
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-secondary">
                          <FileText className="h-4 w-4 text-primary" />
                        </div>
                        <span className="text-sm font-medium">{doc.name}</span>
                      </div>
                    </td>
                    <td className="py-3 pr-4 hidden sm:table-cell">
                      <Badge variant="secondary">{doc.type}</Badge>
                    </td>
                    <td className="py-3 pr-4 hidden md:table-cell text-sm text-muted-foreground">{doc.size}</td>
                    <td className="py-3 pr-4">
                      <Badge
                        className={
                          doc.risk === "High"
                            ? "bg-red-500/10 text-red-600 border-red-500/20"
                            : doc.risk === "Medium"
                            ? "bg-amber-500/10 text-amber-600 border-amber-500/20"
                            : "bg-emerald-500/10 text-emerald-600 border-emerald-500/20"
                        }
                        variant="outline"
                      >
                        {doc.risk}
                      </Badge>
                    </td>
                    <td className="py-3 text-right text-sm text-muted-foreground">{doc.date}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
