import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { aiJSON, aiChat, LEGAL_PROMPTS } from "@/lib/ai";

// Analyze document - extract clauses with explanations
export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { documentId, action } = await req.json();

    const document = await db.document.findFirst({
      where: { id: documentId, userId: user.id },
    });

    if (!document) {
      return NextResponse.json({ error: "Document not found" }, { status: 404 });
    }

    const content = document.content || "";
    if (!content.trim()) {
      return NextResponse.json(
        { error: "This document has no text content to analyze. Please upload a text-based file." },
        { status: 400 }
      );
    }

    if (action === "clauses") {
      // Check if clauses already exist
      const existing = await db.clause.findMany({
        where: { documentId },
        orderBy: { order: "asc" },
      });

      if (existing.length > 0) {
        return NextResponse.json({ clauses: existing });
      }

      const clauses = await aiJSON(
        LEGAL_PROMPTS.CLAUSE_EXPLANATION,
        `Break down this document into individual clauses and explain each in plain English:\n\n${content}`
      );

      const clauseList = Array.isArray(clauses) ? clauses : [];
      const created: Array<{
        id: string;
        createdAt: Date;
        documentId: string;
        title: string;
        originalText: string;
        explanation: string;
        order: number;
      }> = [];

      for (let i = 0; i < clauseList.length; i++) {
        const c = clauseList[i] as any;
        const clause = await db.clause.create({
          data: {
            documentId,
            title: c.title || `Clause ${i + 1}`,
            originalText: (c.originalText || "").slice(0, 2000),
            explanation: c.explanation || "",
            order: i,
          },
        });
        created.push(clause);
      }

      return NextResponse.json({ clauses: created });
    }

    if (action === "summary") {
      const summaries = await aiJSON(
        LEGAL_PROMPTS.CONTRACT_SUMMARY,
        `Generate summaries for this document:\n\n${content}`
      );

      await db.document.update({
        where: { id: documentId },
        data: { summary: JSON.stringify(summaries) },
      });

      return NextResponse.json({ summary: summaries });
    }

    if (action === "timeline") {
      const timeline = await aiJSON(
        LEGAL_PROMPTS.TIMELINE,
        `Extract key dates and events from this document:\n\n${content}`
      );

      const timelineList = Array.isArray(timeline) ? timeline : [];
      const created: Array<{
        id: string;
        documentId: string;
        title: string;
        date: string;
        description: string;
        order: number;
      }> = [];

      for (let i = 0; i < timelineList.length; i++) {
        const t = timelineList[i] as any;
        const event = await db.timelineEvent.create({
          data: {
            documentId,
            title: t.title || `Event ${i + 1}`,
            date: t.date || "",
            description: t.description || "",
            order: i,
          },
        });
        created.push(event);
      }

      return NextResponse.json({ timeline: created });
    }

    if (action === "translate") {
      const { language } = await req.json();
      const translation = await aiChat([
        {
          role: "system",
          content: LEGAL_PROMPTS.TRANSLATION,
        },
        {
          role: "user",
          content: `Translate this document to ${language}. Maintain legal meaning and formality:\n\n${content.slice(0, 4000)}`,
        },
      ]);

      return NextResponse.json({ translation });
    }

    if (action === "clause_suggestion") {
      const { clauseType } = await req.json();
      const clause = await aiChat([
        {
          role: "system",
          content: LEGAL_PROMPTS.CLAUSE_SUGGESTION,
        },
        {
          role: "user",
          content: `Generate a professional ${clauseType} clause for a contract. Make it comprehensive and legally sound.`,
        },
      ]);

      return NextResponse.json({ clause });
    }

    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  } catch (error) {
    console.error("Analyze error:", error);
    return NextResponse.json(
      { error: "Analysis failed. Please try again." },
      { status: 500 }
    );
  }
}

// Get document with clauses, risks, timeline
export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const documentId = searchParams.get("documentId");

    if (!documentId) {
      return NextResponse.json({ error: "Document ID required" }, { status: 400 });
    }

    const document = await db.document.findFirst({
      where: { id: documentId, userId: user.id },
      include: {
        clauses: { orderBy: { order: "asc" } },
        risks: { orderBy: { createdAt: "desc" } },
        timeline: { orderBy: { order: "asc" } },
      },
    });

    if (!document) {
      return NextResponse.json({ error: "Document not found" }, { status: 404 });
    }

    return NextResponse.json({ document });
  } catch (error) {
    console.error("Get document error:", error);
    return NextResponse.json({ error: "Failed to fetch document" }, { status: 500 });
  }
}
