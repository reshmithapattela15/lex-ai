import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { aiChat } from "@/lib/ai";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const [documents, risks, chats, cases, notices, comparisons] = await Promise.all([
      db.document.findMany({ where: { userId: user.id } }),
      db.risk.findMany({
        where: { document: { userId: user.id } },
      }),
      db.chat.findMany({ where: { userId: user.id } }),
      db.caseLaw.findMany({ where: { userId: user.id } }),
      db.legalNotice.findMany({ where: { userId: user.id } }),
      db.comparison.findMany({ where: { userId: user.id } }),
    ]);

    // Calculate insights
    const riskTypes = risks.reduce((acc, r) => {
      acc[r.type] = (acc[r.type] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const docTypes = documents.reduce((acc, d) => {
      const t = d.docType || "Unknown";
      acc[t] = (acc[t] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const severityCount = risks.reduce((acc, r) => {
      acc[r.severity] = (acc[r.severity] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    // Monthly trend
    const monthlyData = documents.reduce((acc, d) => {
      const month = new Date(d.createdAt).toLocaleString("default", { month: "short" });
      const existing = acc.find((a) => a.month === month);
      if (existing) {
        existing.count++;
      } else {
        acc.push({ month, count: 1 });
      }
      return acc;
    }, [] as { month: string; count: number }[]);

    const insights = {
      totals: {
        documents: documents.length,
        risks: risks.length,
        chats: chats.length,
        cases: cases.length,
        notices: notices.length,
        comparisons: comparisons.length,
      },
      riskTypes: Object.entries(riskTypes).map(([name, count]) => ({ name, count })),
      docTypes: Object.entries(docTypes).map(([name, count]) => ({ name, count })),
      severityCount: Object.entries(severityCount).map(([name, count]) => ({ name, count })),
      monthlyData,
      avgRiskPerDoc: documents.length > 0 ? (risks.length / documents.length).toFixed(1) : "0",
    };

    return NextResponse.json({ insights });
  } catch (error) {
    console.error("Insights error:", error);
    return NextResponse.json({ error: "Failed to fetch insights" }, { status: 500 });
  }
}
