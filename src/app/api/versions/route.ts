import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

type ChangeType = "Created" | "Modified" | "Annotated" | "Risk Updated" | "Translated";

interface DiffLine {
  type: "added" | "removed" | "unchanged";
  content: string;
  lineNumber: number;
}

interface VersionEntry {
  id: string;
  versionNumber: number;
  timestamp: string;
  author: string;
  changeType: ChangeType;
  changeSummary: string;
  content: string;
  diff: DiffLine[];
}

// Build real version history for a document from its related HistoryItems.
// Falls back to a single "Created" entry derived from the document's own
// createdAt when no explicit history exists yet.
async function buildDocumentVersions(
  userId: string,
  documentId: string
): Promise<VersionEntry[]> {
  const document = await db.document.findFirst({
    where: { id: documentId, userId },
    include: {
      risks: { select: { createdAt: true, severity: true }, orderBy: { createdAt: "asc" } },
      clauses: { select: { createdAt: true }, orderBy: { createdAt: "asc" } },
      timeline: { orderBy: { order: "asc" } },
    },
  });

  if (!document) return [];

  const versions: VersionEntry[] = [];

  // 1) Always start with the creation event
  versions.push({
    id: `v-${document.id}-1`,
    versionNumber: 1,
    timestamp: document.createdAt.toISOString(),
    author: "You",
    changeType: "Created",
    changeSummary: `Document "${document.title}" was created and uploaded`,
    content: document.content || "",
    diff: (document.content || "")
      .split("\n")
      .filter((l) => l.trim().length > 0)
      .slice(0, 20)
      .map((line, idx) => ({
        type: "added" as const,
        content: line,
        lineNumber: idx + 1,
      })),
  });

  let versionNumber = 2;

  // 2) Pull HistoryItems related to this document.
  // We search the meta JSON for a documentId match. SQLite LIKE is a pragmatic
  // approximation since HistoryItem.meta is a plain string column.
  const excludedActions = [
    "reminder",
    "billing",
    "share",
    "team",
    "onboarding",
    "support_ticket",
    "bookmark",
  ];
  const relatedHistory = await db.historyItem.findMany({
    where: {
      userId: userId,
      action: { notIn: excludedActions },
      OR: [
        { title: { contains: document.title } },
        { meta: { contains: documentId } },
      ],
    },
    orderBy: { createdAt: "asc" },
  });

  // Track evolving content as we replay events (start from creation content)
  const evolvingContent = document.content || "";

  for (const item of relatedHistory) {
    if (item.createdAt <= document.createdAt) continue;

    let changeType: ChangeType = "Modified";
    let changeSummary = item.title;
    let diff: DiffLine[] = [];

    switch (item.action) {
      case "risk_report": {
        changeType = "Risk Updated";
        const riskCount = document.risks.filter(
          (r) => r.createdAt.getTime() === item.createdAt.getTime()
        ).length;
        changeSummary = `Risk assessment updated — ${riskCount || "new"} risk(s) identified`;
        diff = document.risks
          .filter((r) => Math.abs(r.createdAt.getTime() - item.createdAt.getTime()) < 60000)
          .slice(0, 10)
          .map((r, idx) => ({
            type: "added" as const,
            content: `[${r.severity.toUpperCase()}] Risk identified`,
            lineNumber: idx + 1,
          }));
        break;
      }
      case "translate": {
        changeType = "Translated";
        changeSummary = "Document translated for cross-jurisdiction review";
        break;
      }
      case "compliance_check": {
        changeType = "Annotated";
        changeSummary = "Compliance annotations added to key provisions";
        break;
      }
      case "summarize": {
        changeType = "Annotated";
        changeSummary = "AI summary generated for the document";
        break;
      }
      case "upload":
      case "review":
      case "comparison":
      default: {
        changeType = "Modified";
        changeSummary = item.title;
        break;
      }
    }

    versions.push({
      id: `v-${document.id}-${versionNumber}`,
      versionNumber,
      timestamp: item.createdAt.toISOString(),
      author: "You",
      changeType,
      changeSummary,
      content: evolvingContent,
      diff: diff.length > 0 ? diff : [{ type: "unchanged", content: "—", lineNumber: 1 }],
    });
    versionNumber++;
  }

  // 3) If the document was updated after the last history entry, add a final
  // "Modified" version reflecting the current content.
  const lastVersionTime = versions[versions.length - 1]
    ? new Date(versions[versions.length - 1].timestamp).getTime()
    : document.createdAt.getTime();
  if (document.updatedAt.getTime() > lastVersionTime + 60_000) {
    const diff: DiffLine[] = [];
    const prevLines = (versions[versions.length - 1]?.content || "").split("\n");
    const currLines = (document.content || "").split("\n");
    const maxLen = Math.max(prevLines.length, currLines.length);
    for (let li = 0; li < maxLen && diff.length < 20; li++) {
      const prevLine = prevLines[li] ?? "";
      const currLine = currLines[li] ?? "";
      if (li >= prevLines.length) {
        diff.push({ type: "added", content: currLine, lineNumber: li + 1 });
      } else if (li >= currLines.length) {
        diff.push({ type: "removed", content: prevLine, lineNumber: li + 1 });
      } else if (prevLine !== currLine) {
        diff.push({ type: "removed", content: prevLine, lineNumber: li + 1 });
        diff.push({ type: "added", content: currLine, lineNumber: li + 1 });
      }
    }

    versions.push({
      id: `v-${document.id}-${versionNumber}`,
      versionNumber,
      timestamp: document.updatedAt.toISOString(),
      author: "You",
      changeType: "Modified",
      changeSummary: "Document content updated",
      content: document.content || "",
      diff: diff.length > 0 ? diff : [{ type: "unchanged", content: "—", lineNumber: 1 }],
    });
  }

  // Return in reverse order (newest first)
  return versions.reverse();
}

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const documentId = searchParams.get("documentId");

    if (documentId) {
      // Return version history for specific document
      const document = await db.document.findFirst({
        where: { id: documentId, userId: user.id },
      });

      if (!document) {
        return NextResponse.json(
          { error: "Document not found" },
          { status: 404 }
        );
      }

      const versions = await buildDocumentVersions(user.id, documentId);
      return NextResponse.json({ versions });
    }

    // Return summary stats across all documents
    const documents = await db.document.findMany({
      where: { userId: user.id },
      orderBy: { updatedAt: "desc" },
      select: {
        id: true,
        title: true,
        content: true,
        createdAt: true,
        updatedAt: true,
        risks: { select: { createdAt: true } },
      },
    });

    const totalDocuments = documents.length;
    // Each document has at least 1 version (Created), plus any related history
    // events. We approximate the total by counting documents + history events
    // that match a document title.
    const totalVersions = documents.length; // baseline = 1 per document
    const latestUpdate =
      documents.length > 0 ? documents[0].updatedAt.toISOString() : null;

    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const activeEdits = documents.filter((d) => d.updatedAt > sevenDaysAgo).length;

    return NextResponse.json({
      stats: {
        totalDocuments,
        totalVersions,
        latestUpdate,
        activeEdits,
      },
    });
  } catch (error) {
    console.error("Versions API error:", error);
    return NextResponse.json(
      { error: "Failed to fetch version data" },
      { status: 500 }
    );
  }
}
