"use client";

import { useEffect, useState, useMemo, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  BarChart3,
  TrendingUp,
  TrendingDown,
  FileText,
  MessageSquare,
  ShieldAlert,
  Clock,
  Flame,
  Award,
  Activity,
  Calendar,
  Zap,
  Target,
  Lightbulb,
  AlertCircle,
  Sparkles,
  Loader2,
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

// ===== Types =====
interface DailyActivity {
  date: string;
  documents: number;
  chats: number;
  risks: number;
  summaries: number;
}

interface ActionDistributionItem {
  action: string;
  count: number;
}

interface TopDocument {
  id: string;
  title: string;
  type: string | null;
  createdAt: string;
  updatedAt: string;
}

interface AnalyticsData {
  totals: {
    documents: number;
    chats: number;
    chatMessages: number;
    historyItems: number;
  };
  dailyActivity: DailyActivity[];
  actionDistribution: ActionDistributionItem[];
  topDocuments: TopDocument[];
  productivity: {
    documentsThisWeek: number;
    documentsLastWeek: number;
    documentsChangePct: number | null;
    aiChatsThisWeek: number;
    aiChatsLastWeek: number;
    aiChatsChangePct: number | null;
    avgRiskScore: number | null;
  };
  streak: {
    current: number;
    longest: number;
    totalActiveDays: number;
  };
  hourlyHeatmap: number[];
}

type RangeKey = "7d" | "30d" | "90d";

// ===== Helpers =====
function formatShortDate(s: string): string {
  const d = new Date(s + "T00:00:00");
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function formatRelative(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

function prettifyAction(action: string): string {
  return action
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

// ===== Constants =====
const SERIES_CONFIG = [
  { key: "documents" as const, label: "Documents", color: "#f59e0b" },
  { key: "chats" as const, label: "AI Chats", color: "#10b981" },
  { key: "risks" as const, label: "Risks", color: "#f43f5e" },
  { key: "summaries" as const, label: "Summaries", color: "#f97316" },
];

const DONUT_COLORS = [
  "#f59e0b",
  "#10b981",
  "#f43f5e",
  "#f97316",
  "#a855f7",
  "#06b6d4",
  "#84cc16",
  "#ec4899",
];

const RANGE_OPTIONS: { key: RangeKey; label: string }[] = [
  { key: "7d", label: "7 Days" },
  { key: "30d", label: "30 Days" },
  { key: "90d", label: "90 Days" },
];

// ===== Sparkline Component =====
function Sparkline({ data, color }: { data: number[]; color: string }) {
  const w = 80;
  const h = 24;
  if (data.length === 0) {
    return <svg width={w} height={h} />;
  }
  const max = Math.max(...data, 1);
  const min = Math.min(...data, 0);
  const range = max - min || 1;
  const step = data.length > 1 ? w / (data.length - 1) : w;
  const pathD =
    "M " +
    data
      .map((v, i) => {
        const x = i * step;
        const y = h - ((v - min) / range) * (h - 2) - 1;
        return `${x.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join(" L ");
  const lastX = (data.length - 1) * step;
  const lastY = h - ((data[data.length - 1] - min) / range) * (h - 2) - 1;
  return (
    <svg width={w} height={h} className="overflow-visible">
      <motion.path
        d={pathD}
        fill="none"
        stroke={color}
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 1, ease: "easeOut" }}
      />
      <motion.circle
        cx={lastX}
        cy={lastY}
        r={2.5}
        fill={color}
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ delay: 0.8, type: "spring", stiffness: 300 }}
      />
    </svg>
  );
}

// ===== Activity Line Chart =====
interface ActivityLineChartProps {
  data: DailyActivity[];
}

function ActivityLineChart({ data }: ActivityLineChartProps) {
  const [hovered, setHovered] = useState<{
    idx: number;
    series: string;
  } | null>(null);
  const [chartReady, setChartReady] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setChartReady(true), 100);
    return () => clearTimeout(t);
  }, []);

  const width = 800;
  const height = 320;
  const padding = { top: 20, right: 20, bottom: 36, left: 36 };
  const innerW = width - padding.left - padding.right;
  const innerH = height - padding.top - padding.bottom;

  const maxVal = useMemo(() => {
    let m = 1;
    for (const d of data) {
      m = Math.max(m, d.documents, d.chats, d.risks, d.summaries);
    }
    return Math.ceil(m * 1.2);
  }, [data]);

  const stepX = data.length > 1 ? innerW / (data.length - 1) : innerW;
  const yScale = (v: number) => innerH - (v / maxVal) * innerH;

  const xLabelEvery = data.length <= 7 ? 1 : 5;

  const yTicks = 4;
  const yTickValues = Array.from({ length: yTicks + 1 }, (_, i) =>
    Math.round((maxVal / yTicks) * i)
  );

  return (
    <div className="w-full overflow-x-auto scrollbar-thin">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full min-w-[600px] h-auto"
        preserveAspectRatio="xMidYMid meet"
      >
        <defs>
          {SERIES_CONFIG.map((s) => (
            <linearGradient
              key={s.key}
              id={`area-${s.key}`}
              x1="0"
              y1="0"
              x2="0"
              y2="1"
            >
              <stop offset="0%" stopColor={s.color} stopOpacity={0.25} />
              <stop offset="100%" stopColor={s.color} stopOpacity={0} />
            </linearGradient>
          ))}
        </defs>

        {/* Grid lines + Y axis labels */}
        {yTickValues.map((v, i) => {
          const y = padding.top + yScale(v);
          return (
            <g key={`grid-${i}`}>
              <line
                x1={padding.left}
                y1={y}
                x2={width - padding.right}
                y2={y}
                stroke="currentColor"
                strokeOpacity={0.08}
                strokeWidth={1}
                strokeDasharray={i === 0 ? "0" : "4 4"}
              />
              <text
                x={padding.left - 8}
                y={y + 4}
                textAnchor="end"
                className="fill-muted-foreground"
                style={{ fontSize: 10 }}
              >
                {v}
              </text>
            </g>
          );
        })}

        {/* X axis labels (every 5 days) */}
        {data.map((d, i) => {
          if (i % xLabelEvery !== 0 && i !== data.length - 1) return null;
          const x = padding.left + i * stepX;
          return (
            <text
              key={`x-${i}`}
              x={x}
              y={height - padding.bottom + 18}
              textAnchor="middle"
              className="fill-muted-foreground"
              style={{ fontSize: 10 }}
            >
              {formatShortDate(d.date)}
            </text>
          );
        })}

        {/* Area fills + lines */}
        {SERIES_CONFIG.map((s) => {
          const pts = data.map((d, i) => ({
            x: padding.left + i * stepX,
            y: padding.top + yScale(d[s.key]),
          }));
          if (pts.length === 0) return null;
          const lineD =
            "M " + pts.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" L ");
          const areaD =
            lineD +
            ` L ${pts[pts.length - 1].x.toFixed(1)} ${(padding.top + innerH).toFixed(
              1
            )}` +
            ` L ${pts[0].x.toFixed(1)} ${(padding.top + innerH).toFixed(1)} Z`;
          const pathLen = 4000; // generous upper bound for stroke-dasharray
          return (
            <g key={`series-${s.key}`}>
              <motion.path
                d={areaD}
                fill={`url(#area-${s.key})`}
                initial={{ opacity: 0 }}
                animate={{ opacity: chartReady ? 1 : 0 }}
                transition={{ duration: 0.8, delay: 0.2 }}
              />
              <motion.path
                d={lineD}
                fill="none"
                stroke={s.color}
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{
                  strokeDasharray: pathLen,
                  strokeDashoffset: chartReady ? 0 : pathLen,
                  transition: "stroke-dashoffset 1.6s ease-out",
                }}
              />
              {/* Data points */}
              {pts.map((p, i) => (
                <motion.circle
                  key={`pt-${s.key}-${i}`}
                  cx={p.x}
                  cy={p.y}
                  r={hovered?.idx === i ? 5 : 3}
                  fill="var(--card)"
                  stroke={s.color}
                  strokeWidth={2}
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.5 + i * 0.02 }}
                  style={{ cursor: "pointer" }}
                  onMouseEnter={() => setHovered({ idx: i, series: s.key })}
                  onMouseLeave={() => setHovered(null)}
                />
              ))}
            </g>
          );
        })}

        {/* Hover tooltip */}
        {hovered && data[hovered.idx] && (
          <g>
            <line
              x1={padding.left + hovered.idx * stepX}
              y1={padding.top}
              x2={padding.left + hovered.idx * stepX}
              y2={padding.top + innerH}
              stroke="currentColor"
              strokeOpacity={0.2}
              strokeWidth={1}
              strokeDasharray="2 3"
            />
            <foreignObject
              x={Math.min(
                padding.left + hovered.idx * stepX + 8,
                width - 180
              )}
              y={padding.top + 4}
              width={170}
              height={120}
            >
              <div className="bg-popover border border-border rounded-lg shadow-lg p-2.5 text-xs">
                <div className="font-semibold mb-1.5 text-foreground">
                  {formatShortDate(data[hovered.idx].date)}
                </div>
                <div className="space-y-1">
                  {SERIES_CONFIG.map((s) => (
                    <div
                      key={s.key}
                      className="flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-1.5">
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ background: s.color }}
                        />
                        <span className="text-muted-foreground">{s.label}</span>
                      </div>
                      <span className="font-medium tabular-nums">
                        {data[hovered.idx][s.key]}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </foreignObject>
          </g>
        )}
      </svg>
    </div>
  );
}

// ===== Donut Chart =====
interface DonutChartProps {
  data: ActionDistributionItem[];
}

function DonutChart({ data }: DonutChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const total = data.reduce((sum, d) => sum + d.count, 0);
  const size = 200;
  const strokeW = 28;
  const r = (size - strokeW) / 2;
  const cx = size / 2;
  const cy = size / 2;
  const circumference = 2 * Math.PI * r;

  const segments = data.slice(0, 8).reduce<
    Array<
      ActionDistributionItem & {
        color: string;
        dasharray: string;
        dashoffset: number;
        portion: number;
      }
    >
  >((acc, d, i) => {
    const portion = total > 0 ? d.count / total : 0;
    const segLen = portion * circumference;
    const cumulative = acc.length > 0 ? acc[acc.length - 1].dashoffset : 0;
    const prevLen = acc.length > 0
      ? parseFloat(acc[acc.length - 1].dasharray.split(" ")[0])
      : 0;
    acc.push({
      ...d,
      color: DONUT_COLORS[i % DONUT_COLORS.length],
      dasharray: `${segLen} ${circumference - segLen}`,
      dashoffset: cumulative - prevLen,
      portion,
    });
    return acc;
  }, []);
  const centerPct =
    hoveredIdx !== null && segments[hoveredIdx]
      ? Math.round(segments[hoveredIdx].portion * 100)
      : null;
  const centerLabel =
    hoveredIdx !== null && segments[hoveredIdx]
      ? prettifyAction(segments[hoveredIdx].action)
      : "Total";

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6">
      <div className="relative shrink-0">
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <circle
            cx={cx}
            cy={cy}
            r={r}
            fill="none"
            stroke="currentColor"
            strokeOpacity={0.06}
            strokeWidth={strokeW}
          />
          {segments.map((s, i) => (
            <motion.circle
              key={s.action}
              cx={cx}
              cy={cy}
              r={r}
              fill="none"
              stroke={s.color}
              strokeWidth={hoveredIdx === i ? strokeW + 4 : strokeW}
              strokeDasharray={s.dasharray}
              strokeDashoffset={s.dashoffset}
              strokeLinecap="butt"
              transform={`rotate(-90 ${cx} ${cy})`}
              onMouseEnter={() => setHoveredIdx(i)}
              onMouseLeave={() => setHoveredIdx(null)}
              style={{
                cursor: "pointer",
                transition: "stroke-width 0.2s ease",
              }}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.1 + i * 0.05, duration: 0.3 }}
            />
          ))}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <span className="text-2xl font-bold tabular-nums">
            {centerPct !== null ? `${centerPct}%` : total}
          </span>
          <span className="text-[10px] text-muted-foreground uppercase tracking-wider mt-0.5 text-center max-w-[100px] truncate">
            {centerLabel}
          </span>
        </div>
      </div>
      <div className="flex-1 w-full space-y-1.5 min-w-0">
        {segments.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-4">
            No activity yet
          </p>
        ) : (
          segments.map((s, i) => (
            <motion.div
              key={s.action}
              initial={{ opacity: 0, x: 8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.1 + i * 0.04 }}
              onMouseEnter={() => setHoveredIdx(i)}
              onMouseLeave={() => setHoveredIdx(null)}
              className={`flex items-center gap-2 rounded-md px-2 py-1 transition-colors cursor-pointer ${
                hoveredIdx === i ? "bg-accent/40" : ""
              }`}
            >
              <span
                className="h-2.5 w-2.5 rounded-sm shrink-0"
                style={{ background: s.color }}
              />
              <span className="text-sm flex-1 truncate">
                {prettifyAction(s.action)}
              </span>
              <span className="text-xs text-muted-foreground tabular-nums">
                {s.count}
              </span>
              <span className="text-xs font-medium tabular-nums w-10 text-right">
                {Math.round(s.portion * 100)}%
              </span>
            </motion.div>
          ))
        )}
      </div>
    </div>
  );
}

// ===== Hourly Heatmap =====
function HourlyHeatmap({ data }: { data: number[] }) {
  const max = Math.max(...data, 1);
  return (
    <div className="flex items-end gap-1 h-32 w-full">
      {data.map((v, i) => {
        const ratio = v / max;
        const h = Math.max(4, ratio * 100);
        // Intensity color: light brown to deep brown
        const intensity = 0.15 + ratio * 0.85;
        const color = `oklch(${(0.55 + (1 - ratio) * 0.25).toFixed(2)} 0.1 52)`;
        return (
          <div
            key={i}
            className="flex-1 flex flex-col items-center gap-1 group"
          >
            <div className="flex-1 w-full flex items-end relative">
              <motion.div
                className="w-full rounded-t-md transition-colors"
                style={{ background: color, opacity: intensity }}
                initial={{ height: 0 }}
                whileInView={{ height: `${h}%` }}
                viewport={{ once: true }}
                transition={{
                  duration: 0.6,
                  delay: i * 0.03,
                  ease: "easeOut",
                }}
                whileHover={{ opacity: 1 }}
              />
              {/* Tooltip on hover */}
              <div className="absolute -top-8 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10">
                <div className="bg-popover border border-border rounded-md shadow-lg px-2 py-1 text-[10px] whitespace-nowrap">
                  <span className="font-medium tabular-nums">{v}</span>
                  <span className="text-muted-foreground ml-1">@ {i}:00</span>
                </div>
              </div>
            </div>
            <span className="text-[8px] text-muted-foreground tabular-nums">
              {i % 3 === 0 ? `${i}` : ""}
            </span>
          </div>
        );
      })}
    </div>
  );
}

// ===== Stat Card =====
interface StatCardProps {
  label: string;
  value: number | string;
  changePct: number | null;
  changeLabel?: string;
  icon: typeof FileText;
  sparkData: number[];
  color: string;
  delay: number;
}

function QuickStatCard({
  label,
  value,
  changePct,
  changeLabel,
  icon: Icon,
  sparkData,
  color,
  delay,
}: StatCardProps) {
  const isUp = (changePct ?? 0) >= 0;
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.4 }}
      whileHover={{ y: -4 }}
    >
      <Card className="glass-card card-hover card-glow overflow-hidden relative">
        <CardContent className="p-4">
          <div className="flex items-start justify-between gap-2">
            <div className="space-y-1 min-w-0">
              <p className="text-xs text-muted-foreground uppercase tracking-wider truncate">
                {label}
              </p>
              <p className="text-2xl font-bold tabular-nums">{value}</p>
            </div>
            <div
              className="h-9 w-9 rounded-lg flex items-center justify-center shrink-0"
              style={{
                background: `linear-gradient(135deg, ${color}, ${color}99)`,
              }}
            >
              <Icon className="h-4 w-4 text-white" />
            </div>
          </div>
          <div className="mt-3 flex items-end justify-between gap-2">
            <div className="flex items-center gap-1.5">
              {changePct !== null ? (
                <Badge
                  variant="secondary"
                  className={`text-xs ${
                    isUp
                      ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                      : "bg-rose-500/15 text-rose-700 dark:text-rose-400"
                  }`}
                >
                  {isUp ? (
                    <TrendingUp className="h-3 w-3 mr-0.5" />
                  ) : (
                    <TrendingDown className="h-3 w-3 mr-0.5" />
                  )}
                  {isUp ? "+" : ""}
                  {changePct}%
                </Badge>
              ) : (
                <Badge variant="secondary" className="text-xs">
                  —
                </Badge>
              )}
              {changeLabel && (
                <span className="text-[10px] text-muted-foreground truncate">
                  {changeLabel}
                </span>
              )}
            </div>
            <Sparkline data={sparkData} color={color} />
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

// ===== Skeleton =====
function AnalyticsSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="h-9 w-64 skeleton-loading rounded-md" />
          <div className="h-4 w-80 skeleton-loading rounded-md" />
        </div>
        <div className="h-9 w-72 skeleton-loading rounded-md" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-32 skeleton-loading rounded-xl"
            style={{ animationDelay: `${i * 0.1}s` }}
          />
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 h-96 skeleton-loading rounded-xl" />
        <div className="h-96 skeleton-loading rounded-xl" />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="h-72 skeleton-loading rounded-xl" />
        <div className="h-72 skeleton-loading rounded-xl" />
      </div>
      <div className="h-64 skeleton-loading rounded-xl" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="h-40 skeleton-loading rounded-xl"
            style={{ animationDelay: `${i * 0.1}s` }}
          />
        ))}
      </div>
    </div>
  );
}

// ===== Empty State =====
function EmptyState({ onRetry }: { onRetry: () => void }) {
  return (
    <Card className="glass-card">
      <CardContent className="p-12 flex flex-col items-center text-center">
        <motion.div
          animate={{
            y: [0, -10, 0],
            rotate: [0, 5, -5, 0],
          }}
          transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
          className="h-16 w-16 rounded-2xl gradient-bg flex items-center justify-center mb-4"
        >
          <BarChart3 className="h-8 w-8 text-white" />
        </motion.div>
        <h3 className="text-lg font-semibold mb-1">No analytics data yet</h3>
        <p className="text-sm text-muted-foreground max-w-md mb-6">
          Start uploading documents, chatting with the AI assistant, or running
          risk reports to see your activity trends and productivity insights here.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <Button
            onClick={onRetry}
            variant="outline"
            className="glass-input"
          >
            <Activity className="h-4 w-4 mr-2" />
            Refresh
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

// ===== Insights Cards =====
interface InsightCardProps {
  icon: typeof TrendingUp;
  title: string;
  description: string;
  color: string;
  delay: number;
}

function InsightCard({
  icon: Icon,
  title,
  description,
  color,
  delay,
}: InsightCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ delay, duration: 0.4 }}
      whileHover={{ y: -4 }}
    >
      <Card className="glass-card card-hover h-full">
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            <div
              className="h-10 w-10 rounded-lg flex items-center justify-center shrink-0"
              style={{
                background: `linear-gradient(135deg, ${color}, ${color}99)`,
              }}
            >
              <Icon className="h-5 w-5 text-white" />
            </div>
            <div className="space-y-1 min-w-0">
              <h4 className="text-sm font-semibold">{title}</h4>
              <p className="text-xs text-muted-foreground leading-relaxed">
                {description}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

// ===== Main Component =====
export function AnalyticsView() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [range, setRange] = useState<RangeKey>("30d");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/analytics");
      if (!res.ok) {
        if (res.status === 401) {
          setError("Please sign in to view analytics");
        } else {
          setError("Failed to load analytics data");
        }
        return;
      }
      const json = (await res.json()) as AnalyticsData;
      setData(json);
    } catch {
      setError("Network error while loading analytics");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Filter daily activity based on selected range
  const filteredDaily = useMemo(() => {
    if (!data) return [];
    if (range === "7d") return data.dailyActivity.slice(-7);
    if (range === "30d") return data.dailyActivity;
    if (range === "90d") return data.dailyActivity; // API returns 30 days
    return data.dailyActivity;
  }, [data, range]);

  // Compute sparkline data for quick stats (last 14 days of activity)
  const sparkDocs = useMemo(() => {
    if (!data) return [];
    return data.dailyActivity.slice(-14).map((d) => d.documents);
  }, [data]);
  const sparkChats = useMemo(() => {
    if (!data) return [];
    return data.dailyActivity.slice(-14).map((d) => d.chats);
  }, [data]);
  const sparkRisks = useMemo(() => {
    if (!data) return [];
    return data.dailyActivity.slice(-14).map((d) => d.risks);
  }, [data]);
  const sparkActivity = useMemo(() => {
    if (!data) return [];
    return data.dailyActivity.slice(-14).map((d) =>
      d.documents + d.chats + d.risks + d.summaries
    );
  }, [data]);

  // Mock time saved (estimate: 0.5hr per document, 0.25hr per chat)
  const timeSavedHours = useMemo(() => {
    if (!data) return 0;
    return Math.round(
      data.totals.documents * 0.5 + data.totals.chats * 0.25
    );
  }, [data]);

  // Hour of peak activity
  const peakHour = useMemo(() => {
    if (!data) return null;
    const arr = data.hourlyHeatmap;
    if (arr.length === 0) return null;
    let maxIdx = 0;
    let maxV = arr[0];
    for (let i = 1; i < arr.length; i++) {
      if (arr[i] > maxV) {
        maxV = arr[i];
        maxIdx = i;
      }
    }
    if (maxV === 0) return null;
    return maxIdx;
  }, [data]);

  // AI usage breakdown (derived from action distribution)
  const aiUsageBreakdown = useMemo(() => {
    if (!data) return { items: [], total: 0 };
    const map: Record<string, number> = {};
    for (const item of data.actionDistribution) {
      const a = item.action;
      if (a === "chat" || a === "summarize" || a === "compliance_check" || a === "template" || a === "translate") {
        map[a] = (map[a] || 0) + item.count;
      }
    }
    const total = Object.values(map).reduce((s, v) => s + v, 0);
    const labels: Record<string, string> = {
      chat: "AI Chat",
      summarize: "Summarize",
      compliance_check: "Compliance",
      template: "Template",
      translate: "Translate",
    };
    const colors: Record<string, string> = {
      chat: "#10b981",
      summarize: "#f97316",
      compliance_check: "#a855f7",
      template: "#f59e0b",
      translate: "#06b6d4",
    };
    const result = Object.entries(map).map(([k, v]) => ({
      key: k,
      label: labels[k] || prettifyAction(k),
      count: v,
      pct: total > 0 ? (v / total) * 100 : 0,
      color: colors[k] || "#84cc16",
    }));
    return { items: result, total };
  }, [data]);

  // Compute document activity sparkline for top documents (mock from creation date)
  const topDocSparks = useMemo(() => {
    if (!data) return new Map<string, number[]>();
    const m = new Map<string, number[]>();
    for (const doc of data.topDocuments) {
      // Derive a deterministic mini sparkline from doc id
      const seed = doc.id
        .split("")
        .reduce((acc, c) => acc + c.charCodeAt(0), 0);
      const spark = Array.from({ length: 10 }, (_, i) =>
        ((seed * (i + 1)) % 7) + 1
      );
      m.set(doc.id, spark);
    }
    return m;
  }, [data]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          <span className="text-sm text-muted-foreground">
            Loading analytics…
          </span>
        </div>
        <AnalyticsSkeleton />
      </div>
    );
  }

  if (error) {
    return (
      <Card className="glass-card">
        <CardContent className="p-8 flex flex-col items-center text-center">
          <AlertCircle className="h-10 w-10 text-rose-500 mb-3" />
          <h3 className="text-base font-semibold mb-1">Couldn&apos;t load analytics</h3>
          <p className="text-sm text-muted-foreground mb-4">{error}</p>
          <Button onClick={loadData} className="gradient-bg text-white">
            <Activity className="h-4 w-4 mr-2" />
            Retry
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (!data) return null;

  const isEmpty =
    data.totals.documents === 0 &&
    data.totals.chats === 0 &&
    data.totals.historyItems === 0;

  if (isEmpty) {
    return (
      <div className="space-y-6">
        <AnalyticsHeader
          range={range}
          onRangeChange={setRange}
        />
        <EmptyState onRetry={loadData} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <AnalyticsHeader range={range} onRangeChange={setRange} />

      {/* Quick Stats Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <QuickStatCard
          label="Total Documents"
          value={data.totals.documents}
          changePct={data.productivity.documentsChangePct}
          changeLabel="vs last week"
          icon={FileText}
          sparkData={sparkDocs}
          color="#f59e0b"
          delay={0}
        />
        <QuickStatCard
          label="AI Chats"
          value={data.totals.chats}
          changePct={data.productivity.aiChatsChangePct}
          changeLabel="vs last week"
          icon={MessageSquare}
          sparkData={sparkChats}
          color="#10b981"
          delay={0.08}
        />
        <QuickStatCard
          label="Risk Reports"
          value={data.actionDistribution.find((a) => a.action === "risk_report")?.count ?? 0}
          changePct={null}
          changeLabel="all-time"
          icon={ShieldAlert}
          sparkData={sparkRisks}
          color="#f43f5e"
          delay={0.16}
        />
        <QuickStatCard
          label="Time Saved"
          value={`${timeSavedHours}h`}
          changePct={null}
          changeLabel="est. saved"
          icon={Clock}
          sparkData={sparkActivity}
          color="#a855f7"
          delay={0.24}
        />
      </div>

      {/* Activity Timeline + Action Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.4 }}
          className="lg:col-span-2"
        >
          <Card className="glass-card card-hover h-full">
            <CardHeader className="pb-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Activity className="h-4 w-4 text-primary" />
                    Activity Timeline
                  </CardTitle>
                  <CardDescription className="text-xs">
                    {range === "7d"
                      ? "Last 7 days"
                      : range === "30d"
                      ? "Last 30 days"
                      : "Last 30 days (90-day view limited to 30 days)"}
                  </CardDescription>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  {SERIES_CONFIG.map((s) => (
                    <div
                      key={s.key}
                      className="flex items-center gap-1.5 text-xs"
                    >
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ background: s.color }}
                      />
                      <span className="text-muted-foreground">{s.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-2">
              <ActivityLineChart data={filteredDaily} />
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.4, delay: 0.1 }}
        >
          <Card className="glass-card card-hover h-full">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <Target className="h-4 w-4 text-primary" />
                Action Distribution
              </CardTitle>
              <CardDescription className="text-xs">
                Breakdown of all your activities
              </CardDescription>
            </CardHeader>
            <CardContent>
              <DonutChart data={data.actionDistribution} />
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Hourly Heatmap (full width) */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.4 }}
      >
        <Card className="glass-card card-hover">
          <CardHeader className="pb-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Clock className="h-4 w-4 text-primary" />
                  Hourly Activity Heatmap
                </CardTitle>
                <CardDescription className="text-xs">
                  When you&apos;re most active (past 30 days, by hour of day)
                  {peakHour !== null && (
                    <span className="ml-1 font-medium text-foreground">
                      • Peak at {peakHour}:00
                    </span>
                  )}
                </CardDescription>
              </div>
              <Badge variant="secondary" className="text-xs">
                <Zap className="h-3 w-3 mr-1" />
                24-hour view
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            <HourlyHeatmap data={data.hourlyHeatmap} />
            <div className="mt-4 flex items-center justify-between text-[10px] text-muted-foreground">
              <span>12 AM</span>
              <span>6 AM</span>
              <span>12 PM</span>
              <span>6 PM</span>
              <span>11 PM</span>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Top Documents + Productivity Card */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.4 }}
        >
          <Card className="glass-card card-hover h-full">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <FileText className="h-4 w-4 text-primary" />
                Top Documents
              </CardTitle>
              <CardDescription className="text-xs">
                Most recently updated documents
              </CardDescription>
            </CardHeader>
            <CardContent>
              {data.topDocuments.length === 0 ? (
                <div className="py-8 text-center text-sm text-muted-foreground">
                  No documents yet
                </div>
              ) : (
                <ScrollArea className="max-h-80 scrollbar-thin">
                  <div className="space-y-2 pr-2">
                    {data.topDocuments.map((doc, i) => (
                      <motion.div
                        key={doc.id}
                        initial={{ opacity: 0, x: -8 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.06 }}
                        className="flex items-center gap-3 rounded-lg p-2 hover:bg-accent/30 transition-colors group"
                      >
                        <div className="h-8 w-8 rounded-md gradient-bg flex items-center justify-center shrink-0">
                          <FileText className="h-4 w-4 text-white" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">
                            {doc.title}
                          </p>
                          <div className="flex items-center gap-2 mt-0.5">
                            {doc.type && (
                              <Badge
                                variant="secondary"
                                className="text-[10px] px-1.5 py-0 h-4"
                              >
                                {doc.type}
                              </Badge>
                            )}
                            <span className="text-[10px] text-muted-foreground">
                              {formatRelative(doc.updatedAt)}
                            </span>
                          </div>
                        </div>
                        <Sparkline
                          data={topDocSparks.get(doc.id) || []}
                          color="#f59e0b"
                        />
                      </motion.div>
                    ))}
                  </div>
                </ScrollArea>
              )}
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.4, delay: 0.1 }}
        >
          <Card className="glass-card card-hover h-full">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <Flame className="h-4 w-4 text-primary" />
                Productivity & Streaks
              </CardTitle>
              <CardDescription className="text-xs">
                Your consistency and momentum over time
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Streak cards */}
              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-xl p-3 bg-gradient-to-br from-orange-500/10 to-amber-500/10 border border-orange-500/20 text-center">
                  <Flame className="h-5 w-5 text-orange-500 mx-auto mb-1" />
                  <p className="text-xl font-bold tabular-nums">
                    {data.streak.current}
                  </p>
                  <p className="text-[10px] text-muted-foreground uppercase tracking-wider">
                    Current
                  </p>
                </div>
                <div className="rounded-xl p-3 bg-gradient-to-br from-amber-500/10 to-yellow-500/10 border border-amber-500/20 text-center">
                  <Award className="h-5 w-5 text-amber-500 mx-auto mb-1" />
                  <p className="text-xl font-bold tabular-nums">
                    {data.streak.longest}
                  </p>
                  <p className="text-[10px] text-muted-foreground uppercase tracking-wider">
                    Longest
                  </p>
                </div>
                <div className="rounded-xl p-3 bg-gradient-to-br from-emerald-500/10 to-green-500/10 border border-emerald-500/20 text-center">
                  <Calendar className="h-5 w-5 text-emerald-500 mx-auto mb-1" />
                  <p className="text-xl font-bold tabular-nums">
                    {data.streak.totalActiveDays}
                  </p>
                  <p className="text-[10px] text-muted-foreground uppercase tracking-wider">
                    Active Days
                  </p>
                </div>
              </div>

              {/* Week-over-week metrics */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground flex items-center gap-2">
                    <FileText className="h-3.5 w-3.5" />
                    Documents this week
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="font-medium tabular-nums">
                      {data.productivity.documentsThisWeek}
                    </span>
                    {data.productivity.documentsChangePct !== null && (
                      <Badge
                        variant="secondary"
                        className={`text-[10px] ${
                          data.productivity.documentsChangePct >= 0
                            ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                            : "bg-rose-500/15 text-rose-700 dark:text-rose-400"
                        }`}
                      >
                        {data.productivity.documentsChangePct >= 0 ? "+" : ""}
                        {data.productivity.documentsChangePct}%
                      </Badge>
                    )}
                  </div>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground flex items-center gap-2">
                    <MessageSquare className="h-3.5 w-3.5" />
                    AI chats this week
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="font-medium tabular-nums">
                      {data.productivity.aiChatsThisWeek}
                    </span>
                    {data.productivity.aiChatsChangePct !== null && (
                      <Badge
                        variant="secondary"
                        className={`text-[10px] ${
                          data.productivity.aiChatsChangePct >= 0
                            ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                            : "bg-rose-500/15 text-rose-700 dark:text-rose-400"
                        }`}
                      >
                        {data.productivity.aiChatsChangePct >= 0 ? "+" : ""}
                        {data.productivity.aiChatsChangePct}%
                      </Badge>
                    )}
                  </div>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground flex items-center gap-2">
                    <ShieldAlert className="h-3.5 w-3.5" />
                    Avg risk score
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="font-medium tabular-nums">
                      {data.productivity.avgRiskScore !== null
                        ? `${data.productivity.avgRiskScore}/100`
                        : "—"}
                    </span>
                    {data.productivity.avgRiskScore !== null && (
                      <Badge
                        variant="secondary"
                        className={`text-[10px] ${
                          data.productivity.avgRiskScore < 40
                            ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                            : data.productivity.avgRiskScore < 70
                            ? "bg-amber-500/15 text-amber-700 dark:text-amber-400"
                            : "bg-rose-500/15 text-rose-700 dark:text-rose-400"
                        }`}
                      >
                        {data.productivity.avgRiskScore < 40
                          ? "Low"
                          : data.productivity.avgRiskScore < 70
                          ? "Medium"
                          : "High"}
                      </Badge>
                    )}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* AI Usage Breakdown */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.4 }}
      >
        <Card className="glass-card card-hover">
          <CardHeader className="pb-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Sparkles className="h-4 w-4 text-primary" />
                  AI Usage Breakdown
                </CardTitle>
                <CardDescription className="text-xs">
                  How you&apos;re using AI features across LexAI
                </CardDescription>
              </div>
              <Badge variant="secondary" className="text-xs">
                <Zap className="h-3 w-3 mr-1" />
                {aiUsageBreakdown.total} total AI actions
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            {aiUsageBreakdown.items.length === 0 ? (
              <div className="py-8 text-center text-sm text-muted-foreground">
                No AI feature usage yet — try the AI Chat or Summarizer
              </div>
            ) : (
              <div className="space-y-4">
                {/* Stacked bar */}
                <div className="h-8 w-full rounded-lg overflow-hidden flex bg-muted">
                  {aiUsageBreakdown.items.map((item, i) => (
                    <motion.div
                      key={item.key}
                      className="h-full"
                      style={{ background: item.color }}
                      initial={{ width: 0 }}
                      whileInView={{ width: `${item.pct}%` }}
                      viewport={{ once: true }}
                      transition={{
                        duration: 0.8,
                        delay: i * 0.1,
                        ease: "easeOut",
                      }}
                      title={`${item.label}: ${item.count} (${item.pct.toFixed(1)}%)`}
                    />
                  ))}
                </div>
                {/* Legend */}
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
                  {aiUsageBreakdown.items.map((item, i) => (
                    <motion.div
                      key={item.key}
                      initial={{ opacity: 0, y: 8 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      transition={{ delay: 0.3 + i * 0.05 }}
                      className="flex items-center gap-2"
                    >
                      <span
                        className="h-3 w-3 rounded-sm shrink-0"
                        style={{ background: item.color }}
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-medium truncate">
                          {item.label}
                        </p>
                        <p className="text-[10px] text-muted-foreground tabular-nums">
                          {item.count} • {item.pct.toFixed(0)}%
                        </p>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* Insights Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <InsightCard
          icon={TrendingUp}
          title="Activity on the rise"
          description={
            data.productivity.documentsChangePct !== null && data.productivity.documentsChangePct > 0
              ? `Your document activity is up ${data.productivity.documentsChangePct}% this week — keep the momentum going!`
              : "Upload more documents to build momentum and unlock deeper insights over time."
          }
          color="#10b981"
          delay={0}
        />
        <InsightCard
          icon={AlertCircle}
          title={
            peakHour !== null
              ? `Most active at ${peakHour}:00–${(peakHour + 1) % 24}:00`
              : "Build a daily habit"
          }
          description={
            peakHour !== null
              ? `You're most productive around ${peakHour}:00. Try scheduling deep review work in this window for maximum focus.`
              : "Try to log in daily — even a single document review builds your streak and unlocks richer insights."
          }
          color="#f59e0b"
          delay={0.08}
        />
        <InsightCard
          icon={Lightbulb}
          title="Boost your workflow"
          description="Try the AI Summarizer for 3x faster contract reviews — extract key clauses, action items, and dates in seconds instead of reading every line."
          color="#a855f7"
          delay={0.16}
        />
      </div>
    </div>
  );
}

// ===== Header Component =====
function AnalyticsHeader({
  range,
  onRangeChange,
}: {
  range: RangeKey;
  onRangeChange: (r: RangeKey) => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="flex flex-col lg:flex-row lg:items-center justify-between gap-4"
    >
      <div className="space-y-1">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
          <span className="text-gradient-animated">Analytics &amp; Insights</span>
        </h1>
        <p className="text-sm text-muted-foreground flex items-center gap-1.5">
          <BarChart3 className="h-3.5 w-3.5" />
          Track your activity, productivity, and AI usage over time
        </p>
      </div>
      <div className="flex items-center gap-1 p-1 rounded-lg bg-muted/50 border border-border/40">
        {RANGE_OPTIONS.map((opt) => (
          <Button
            key={opt.key}
            size="sm"
            variant={range === opt.key ? "default" : "ghost"}
            onClick={() => onRangeChange(opt.key)}
            className={`h-8 text-xs ${
              range === opt.key
                ? "gradient-bg text-white shadow-md"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {opt.label}
          </Button>
        ))}
      </div>
    </motion.div>
  );
}
