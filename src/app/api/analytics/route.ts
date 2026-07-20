import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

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

interface AnalyticsResponse {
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

function toDateKeyLocal(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function startOfDay(d: Date): Date {
  const n = new Date(d);
  n.setHours(0, 0, 0, 0);
  return n;
}

function daysAgo(n: number): Date {
  const d = startOfDay(new Date());
  d.setDate(d.getDate() - n);
  return d;
}

// Convert qualitative risk severity to numeric score 0-100
const SEVERITY_VALUE: Record<string, number> = {
  low: 25,
  medium: 50,
  high: 75,
  critical: 95,
};

function pctChange(curr: number, prev: number): number | null {
  if (prev === 0) {
    return curr > 0 ? 100 : null;
  }
  return Math.round(((curr - prev) / prev) * 100);
}

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Date range: past 30 days (inclusive of today)
    const thirtyDaysAgo = daysAgo(29);

    // Fetch all data in parallel
    const [
      documents30d,
      chats30d,
      chatMessagesCount,
      historyItems30d,
      topDocuments,
      risks,
      totalDocuments,
      totalChats,
      allHistoryActions,
      allHistoryDates,
      allDocDates,
      allChatDates,
      documentsThisWeek,
      documentsLastWeek,
      aiChatsThisWeek,
      aiChatsLastWeek,
    ] = await Promise.all([
      // Documents created in past 30 days
      db.document.findMany({
        where: { userId: user.id, createdAt: { gte: thirtyDaysAgo } },
        select: { createdAt: true },
      }),
      // Chats created in past 30 days
      db.chat.findMany({
        where: { userId: user.id, createdAt: { gte: thirtyDaysAgo } },
        select: { createdAt: true },
      }),
      // Total chat messages (joined via Chat)
      db.message.count({
        where: { chat: { userId: user.id } },
      }),
      // History items in past 30 days (for daily activity + hourly heatmap)
      db.historyItem.findMany({
        where: { userId: user.id, createdAt: { gte: thirtyDaysAgo } },
        select: { action: true, createdAt: true },
      }),
      // Top 5 most recently updated documents
      db.document.findMany({
        where: { userId: user.id },
        orderBy: { updatedAt: "desc" },
        take: 5,
        select: {
          id: true,
          title: true,
          docType: true,
          createdAt: true,
          updatedAt: true,
        },
      }),
      // All risks for the user's documents (for avgRiskScore)
      db.risk.findMany({
        where: { document: { userId: user.id } },
        select: { severity: true },
      }),
      // Total counts (all-time)
      db.document.count({ where: { userId: user.id } }),
      db.chat.count({ where: { userId: user.id } }),
      // All history items (for action distribution)
      db.historyItem.findMany({
        where: { userId: user.id },
        select: { action: true },
      }),
      // All history item creation dates (for streak)
      db.historyItem.findMany({
        where: { userId: user.id },
        select: { createdAt: true },
      }),
      // All document creation dates (for streak)
      db.document.findMany({
        where: { userId: user.id },
        select: { createdAt: true },
      }),
      // All chat creation dates (for streak)
      db.chat.findMany({
        where: { userId: user.id },
        select: { createdAt: true },
      }),
      // Productivity: documents this week
      db.document.count({
        where: { userId: user.id, createdAt: { gte: daysAgo(7) } },
      }),
      // Productivity: documents last week
      db.document.count({
        where: {
          userId: user.id,
          createdAt: { gte: daysAgo(14), lt: daysAgo(7) },
        },
      }),
      // Productivity: chats this week
      db.chat.count({
        where: { userId: user.id, createdAt: { gte: daysAgo(7) } },
      }),
      // Productivity: chats last week
      db.chat.count({
        where: {
          userId: user.id,
          createdAt: { gte: daysAgo(14), lt: daysAgo(7) },
        },
      }),
    ]);

    // === Build daily activity map (all 30 days, even if zero) ===
    const dailyMap: Record<string, DailyActivity> = {};
    for (let i = 29; i >= 0; i--) {
      const d = daysAgo(i);
      const key = toDateKeyLocal(d);
      dailyMap[key] = {
        date: key,
        documents: 0,
        chats: 0,
        risks: 0,
        summaries: 0,
      };
    }

    for (const doc of documents30d) {
      const key = toDateKeyLocal(doc.createdAt);
      if (dailyMap[key]) dailyMap[key].documents += 1;
    }
    for (const chat of chats30d) {
      const key = toDateKeyLocal(chat.createdAt);
      if (dailyMap[key]) dailyMap[key].chats += 1;
    }
    for (const item of historyItems30d) {
      const key = toDateKeyLocal(item.createdAt);
      if (!dailyMap[key]) continue;
      if (item.action === "risk_report") dailyMap[key].risks += 1;
      else if (item.action === "summarize") dailyMap[key].summaries += 1;
    }

    const dailyActivity: DailyActivity[] = Object.values(dailyMap).sort(
      (a, b) => a.date.localeCompare(b.date)
    );

    // === Action distribution ===
    const actionMap: Record<string, number> = {};
    for (const item of allHistoryActions) {
      const a = item.action || "unknown";
      actionMap[a] = (actionMap[a] || 0) + 1;
    }
    const actionDistribution: ActionDistributionItem[] = Object.entries(
      actionMap
    )
      .map(([action, count]) => ({ action, count }))
      .sort((a, b) => b.count - a.count);

    // === Top documents ===
    const topDocsMapped: TopDocument[] = topDocuments.map((d) => ({
      id: d.id,
      title: d.title,
      type: d.docType,
      createdAt: d.createdAt.toISOString(),
      updatedAt: d.updatedAt.toISOString(),
    }));

    // === Productivity metrics ===
    let avgRiskScore: number | null = null;
    if (risks.length > 0) {
      const sum = risks.reduce((acc, r) => {
        const sev = (r.severity || "").toLowerCase();
        return acc + (SEVERITY_VALUE[sev] ?? 50);
      }, 0);
      avgRiskScore = Math.round(sum / risks.length);
    }

    // === Streak calculation ===
    // Build a set of all active days (local date keys)
    const activeDaysSet = new Set<string>();
    for (const h of allHistoryDates) {
      activeDaysSet.add(toDateKeyLocal(h.createdAt));
    }
    for (const d of allDocDates) {
      activeDaysSet.add(toDateKeyLocal(d.createdAt));
    }
    for (const c of allChatDates) {
      activeDaysSet.add(toDateKeyLocal(c.createdAt));
    }

    const sortedActiveDays = Array.from(activeDaysSet).sort((a, b) =>
      a.localeCompare(b)
    );
    const totalActiveDays = sortedActiveDays.length;

    // Current streak: walk backwards from today
    let currentStreak = 0;
    const today = startOfDay(new Date());
    let skippedToday = false;
    for (let i = 0; i < 365; i++) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const key = toDateKeyLocal(d);
      if (activeDaysSet.has(key)) {
        currentStreak += 1;
      } else {
        // Allow today (i=0) to be empty without breaking streak
        if (i === 0 && !skippedToday) {
          skippedToday = true;
          continue;
        }
        break;
      }
    }

    // Longest streak
    let longestStreak = 0;
    let running = 0;
    let prevDate: Date | null = null;
    for (const ds of sortedActiveDays) {
      const d = startOfDay(new Date(ds));
      if (prevDate) {
        const diffDays = Math.round(
          (d.getTime() - prevDate.getTime()) / (24 * 60 * 60 * 1000)
        );
        if (diffDays === 1) {
          running += 1;
        } else {
          running = 1;
        }
      } else {
        running = 1;
      }
      if (running > longestStreak) longestStreak = running;
      prevDate = d;
    }

    // === Hourly heatmap (24 buckets, 0-23) ===
    const hourlyHeatmap = new Array(24).fill(0);
    for (const h of historyItems30d) {
      hourlyHeatmap[h.createdAt.getHours()] += 1;
    }
    for (const d of documents30d) {
      hourlyHeatmap[d.createdAt.getHours()] += 1;
    }
    for (const c of chats30d) {
      hourlyHeatmap[c.createdAt.getHours()] += 1;
    }

    const response: AnalyticsResponse = {
      totals: {
        documents: totalDocuments,
        chats: totalChats,
        chatMessages: chatMessagesCount,
        historyItems: allHistoryActions.length,
      },
      dailyActivity,
      actionDistribution,
      topDocuments: topDocsMapped,
      productivity: {
        documentsThisWeek,
        documentsLastWeek,
        documentsChangePct: pctChange(documentsThisWeek, documentsLastWeek),
        aiChatsThisWeek,
        aiChatsLastWeek,
        aiChatsChangePct: pctChange(aiChatsThisWeek, aiChatsLastWeek),
        avgRiskScore,
      },
      streak: {
        current: currentStreak,
        longest: longestStreak,
        totalActiveDays,
      },
      hourlyHeatmap,
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error("Analytics error:", error);
    return NextResponse.json(
      { error: "Failed to fetch analytics data" },
      { status: 500 }
    );
  }
}
