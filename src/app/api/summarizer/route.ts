import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { aiJSON } from "@/lib/ai";

const SUMMARIZER_PROMPT = `You are LexAI, an expert legal document analyzer. Analyze the provided document and generate a comprehensive summary with extracted information. Respond ONLY with valid JSON in this exact format:
{
  "summary": "the summary text (length depends on summaryType: executive=1-2 paragraphs, detailed=multi-section with headers, keypoints=bullet points only)",
  "keyClauses": [{ "title": "Clause Title", "text": "The clause text", "importance": "high|medium|low" }],
  "actionItems": [{ "description": "What needs to be done", "assignee": "Who (if mentioned)", "dueDate": "When (if mentioned)", "completed": false }],
  "keyDates": [{ "date": "YYYY-MM-DD", "description": "What happens on this date", "type": "effective|expiry|payment|termination|notice|other" }],
  "entities": [{ "name": "Entity name", "role": "Their role in the document" }]
}`;

interface KeyClause {
  title: string;
  text: string;
  importance: "high" | "medium" | "low";
}

interface ActionItem {
  description: string;
  assignee?: string;
  dueDate?: string;
  completed: boolean;
}

interface KeyDate {
  date: string;
  description: string;
  type: "effective" | "expiry" | "payment" | "termination" | "notice" | "other";
}

interface Entity {
  name: string;
  role: string;
}

interface SummarizerResult {
  summary: string;
  keyClauses: KeyClause[];
  actionItems: ActionItem[];
  keyDates: KeyDate[];
  entities: Entity[];
}

const VALID_SUMMARY_TYPES = ["executive", "detailed", "keypoints"] as const;
type SummaryType = (typeof VALID_SUMMARY_TYPES)[number];

const SUMMARY_TYPE_LABELS: Record<SummaryType, string> = {
  executive: "Executive Summary",
  detailed: "Detailed Summary",
  keypoints: "Key Points Only",
};

export async function POST(req: NextRequest) {
  const startTime = Date.now();
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { documentId, summaryType } = await req.json();

    if (!documentId || typeof documentId !== "string") {
      return NextResponse.json(
        { error: "Document ID is required" },
        { status: 400 }
      );
    }

    const type: SummaryType = VALID_SUMMARY_TYPES.includes(summaryType)
      ? (summaryType as SummaryType)
      : "executive";

    // Load document and verify ownership
    const document = await db.document.findFirst({
      where: { id: documentId, userId: user.id },
    });

    if (!document) {
      return NextResponse.json(
        { error: "Document not found" },
        { status: 404 }
      );
    }

    if (!document.content || document.content.trim().length === 0) {
      return NextResponse.json(
        { error: "Document has no content to summarize" },
        { status: 400 }
      );
    }

    // Truncate large documents to keep AI prompt within limits
    const MAX_CHARS = 10000;
    const rawContent = document.content;
    const truncated =
      rawContent.length > MAX_CHARS
        ? rawContent.slice(0, MAX_CHARS) +
          "\n\n[... Document truncated for analysis. Showing first " +
          MAX_CHARS +
          " characters ...]"
        : rawContent;

    const userPrompt = `Document Title: ${document.title}
Document Type: ${document.docType || "Not specified"}
Summary Type: ${SUMMARY_TYPE_LABELS[type]} (produce summary text appropriate for this type)

--- BEGIN DOCUMENT CONTENT ---
${truncated}
--- END DOCUMENT CONTENT ---

Analyze this document and produce:
1. A summary matching the requested summaryType:
   - "executive": 1-2 paragraph high-level overview
   - "detailed": multi-section summary with section headers (use ## for headers and \\n\\n for paragraph breaks)
   - "keypoints": bullet-point list only (each bullet starting with "- ")
2. Key clauses: extract 3-10 most important clauses with title, text, and importance (high|medium|low)
3. Action items: list any obligations, deliverables, or tasks mentioned (with assignee/dueDate if mentioned)
4. Key dates: any effective date, expiry date, payment dates, termination dates, notice periods, etc.
5. Entities: all parties, companies, and people mentioned with their roles

Respond ONLY with the JSON object in the specified format.`;

    const result = await aiJSON<SummarizerResult>(SUMMARIZER_PROMPT, userPrompt);

    // Validate and normalize the response
    const normalized: SummarizerResult = {
      summary:
        typeof result.summary === "string" && result.summary.trim()
          ? result.summary
          : "Unable to generate summary for this document.",
      keyClauses: Array.isArray(result.keyClauses)
        ? result.keyClauses
            .filter(
              (c) =>
                c &&
                typeof c.title === "string" &&
                typeof c.text === "string"
            )
            .slice(0, 15)
            .map((c) => ({
              title: c.title,
              text: c.text,
              importance: (
                ["high", "medium", "low"].includes(c.importance)
                  ? c.importance
                  : "medium"
              ) as KeyClause["importance"],
            }))
        : [],
      actionItems: Array.isArray(result.actionItems)
        ? result.actionItems
            .filter(
              (a) => a && typeof a.description === "string" && a.description.trim()
            )
            .slice(0, 20)
            .map((a) => ({
              description: a.description,
              assignee:
                typeof a.assignee === "string" && a.assignee.trim()
                  ? a.assignee
                  : undefined,
              dueDate:
                typeof a.dueDate === "string" && a.dueDate.trim()
                  ? a.dueDate
                  : undefined,
              completed: Boolean(a.completed),
            }))
        : [],
      keyDates: Array.isArray(result.keyDates)
        ? result.keyDates
            .filter((d) => d && typeof d.date === "string" && d.date.trim())
            .slice(0, 20)
            .map((d) => ({
              date: d.date,
              description:
                typeof d.description === "string" ? d.description : "",
              type: (
                [
                  "effective",
                  "expiry",
                  "payment",
                  "termination",
                  "notice",
                  "other",
                ].includes(d.type)
                  ? d.type
                  : "other"
              ) as KeyDate["type"],
            }))
        : [],
      entities: Array.isArray(result.entities)
        ? result.entities
            .filter((e) => e && typeof e.name === "string" && e.name.trim())
            .slice(0, 25)
            .map((e) => ({
              name: e.name,
              role: typeof e.role === "string" ? e.role : "",
            }))
        : [],
    };

    const processingTime = Date.now() - startTime;

    // Log to history
    await db.historyItem.create({
      data: {
        userId: user.id,
        action: "summarize",
        title: `Summarized: ${document.title}`,
        meta: JSON.stringify({
          documentId: document.id,
          documentTitle: document.title,
          summaryType: type,
          summaryTypeLabel: SUMMARY_TYPE_LABELS[type],
          processingTimeMs: processingTime,
          keyClausesCount: normalized.keyClauses.length,
          actionItemsCount: normalized.actionItems.length,
          keyDatesCount: normalized.keyDates.length,
          entitiesCount: normalized.entities.length,
        }),
      },
    });

    return NextResponse.json({
      result: normalized,
      meta: {
        documentId: document.id,
        documentTitle: document.title,
        summaryType: type,
        summaryTypeLabel: SUMMARY_TYPE_LABELS[type],
        processingTimeMs: processingTime,
      },
    });
  } catch (error) {
    console.error("Summarizer error:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to generate summary. Please try again.",
      },
      { status: 500 }
    );
  }
}

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Get recent summarize actions from history
    const recentSummaries = await db.historyItem.findMany({
      where: {
        userId: user.id,
        action: "summarize",
      },
      orderBy: { createdAt: "desc" },
      take: 20,
    });

    const summaries = recentSummaries.map((item) => {
      try {
        const meta = JSON.parse(item.meta || "{}");
        return {
          id: item.id,
          documentId: meta.documentId || "",
          documentTitle: meta.documentTitle || item.title.replace("Summarized: ", ""),
          summaryType: meta.summaryType || "executive",
          summaryTypeLabel: meta.summaryTypeLabel || "Executive Summary",
          processingTimeMs: meta.processingTimeMs || 0,
          keyClausesCount: meta.keyClausesCount || 0,
          actionItemsCount: meta.actionItemsCount || 0,
          keyDatesCount: meta.keyDatesCount || 0,
          entitiesCount: meta.entitiesCount || 0,
          createdAt: item.createdAt,
        };
      } catch {
        return {
          id: item.id,
          documentId: "",
          documentTitle: item.title.replace("Summarized: ", ""),
          summaryType: "executive",
          summaryTypeLabel: "Executive Summary",
          processingTimeMs: 0,
          keyClausesCount: 0,
          actionItemsCount: 0,
          keyDatesCount: 0,
          entitiesCount: 0,
          createdAt: item.createdAt,
        };
      }
    });

    // Compute aggregate stats
    const totalSummaries = recentSummaries.length;
    const totalProcessingTime = summaries.reduce(
      (sum, s) => sum + (s.processingTimeMs || 0),
      0
    );
    const avgProcessingTimeMs =
      totalSummaries > 0 ? Math.round(totalProcessingTime / totalSummaries) : 0;
    const totalKeyClauses = summaries.reduce(
      (sum, s) => sum + (s.keyClausesCount || 0),
      0
    );
    const totalActionItems = summaries.reduce(
      (sum, s) => sum + (s.actionItemsCount || 0),
      0
    );

    return NextResponse.json({
      summaries,
      stats: {
        totalSummaries,
        avgProcessingTimeMs,
        totalKeyClauses,
        totalActionItems,
      },
    });
  } catch (error) {
    console.error("Get summarizer history error:", error);
    return NextResponse.json(
      { error: "Failed to fetch summarizer history" },
      { status: 500 }
    );
  }
}
