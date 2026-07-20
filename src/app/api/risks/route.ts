import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { aiJSON, LEGAL_PROMPTS } from "@/lib/ai";

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { documentId } = await req.json();

    const document = await db.document.findFirst({
      where: { id: documentId, userId: user.id },
    });

    if (!document) {
      return NextResponse.json({ error: "Document not found" }, { status: 404 });
    }

    // Check existing risks
    const existing = await db.risk.findMany({ where: { documentId } });
    if (existing.length > 0) {
      const score = calculateScore(existing);
      return NextResponse.json({ risks: existing, score });
    }

    const content = document.content || "";
    if (!content.trim()) {
      return NextResponse.json(
        { error: "This document has no text content to analyze. Please upload a text-based file." },
        { status: 400 }
      );
    }
    const result = await aiJSON(
      LEGAL_PROMPTS.RISK_DETECTION,
      `Analyze this document for legal risks:\n\n${content}`
    );

    const riskList = (result as any).risks || [];
    const overallScore = (result as any).overallScore || "low";
    const created: Array<{
      id: string;
      createdAt: Date;
      documentId: string;
      type: string;
      severity: string;
      text: string;
      suggestion: string;
    }> = [];

    for (const r of riskList) {
      const risk = await db.risk.create({
        data: {
          documentId,
          type: r.type || "unknown",
          severity: r.severity || "low",
          text: (r.text || "").slice(0, 1000),
          suggestion: r.suggestion || "",
        },
      });
      created.push(risk);
    }

    await db.document.update({
      where: { id: documentId },
      data: {
        riskScore: overallScore,
        riskCount: created.length,
      },
    });

    // Create notification
    await db.notification.create({
      data: {
        userId: user.id,
        type: "risk",
        title: "Risk detection complete",
        message: `${created.length} risks found in ${document.title}`,
      },
    });

    // Create history entry
    await db.historyItem.create({
      data: {
        userId: user.id,
        action: "risk_report",
        title: document.title,
        meta: JSON.stringify({ documentId, riskCount: created.length }),
      },
    });

    return NextResponse.json({ risks: created, score: overallScore });
  } catch (error) {
    console.error("Risk detection error:", error);
    return NextResponse.json(
      { error: "Risk detection failed. Please try again." },
      { status: 500 }
    );
  }
}

function calculateScore(risks: { severity: string }[]): string {
  if (risks.some((r) => r.severity === "critical")) return "critical";
  if (risks.some((r) => r.severity === "high")) return "high";
  if (risks.some((r) => r.severity === "medium")) return "medium";
  return "low";
}
