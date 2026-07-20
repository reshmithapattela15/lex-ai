import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

type ChangeType = "Created" | "Modified" | "Annotated" | "Risk Updated" | "Translated";

interface DiffLine {
  type: "added" | "removed" | "unchanged";
  content: string;
  lineNumber: number;
}

// Helper: generate mock version data from document content
function generateMockVersions(
  docId: string,
  docTitle: string,
  docContent: string,
  docCreatedAt: Date,
  docUpdatedAt: Date
) {
  const authors = ["Alex Thompson", "Sarah Chen", "Michael Park", "Elena Rodriguez"];
  const changeTypes: ChangeType[] = ["Created", "Modified", "Annotated", "Risk Updated", "Translated"];

  const contentLines = docContent.split("\n").filter((l) => l.trim().length > 0);
  const hasContent = contentLines.length > 0;

  // Generate 3-5 versions
  const numVersions = Math.max(3, Math.min(5, Math.ceil(contentLines.length / 3) || 3));
  const versions = [];

  const timeSpan = docUpdatedAt.getTime() - docCreatedAt.getTime();
  const minInterval = Math.max(timeSpan / (numVersions + 1), 3600000); // at least 1h apart

  for (let i = 0; i < numVersions; i++) {
    const versionNumber = i + 1;
    const changeType = i === 0 ? "Created" : changeTypes[Math.min(i, changeTypes.length - 1)];
    const author = authors[i % authors.length];

    // Calculate timestamp: spread between createdAt and updatedAt
    const offset = timeSpan > 0
      ? docCreatedAt.getTime() + (timeSpan * i) / (numVersions - 1 || 1)
      : docCreatedAt.getTime() + i * minInterval;
    const timestamp = new Date(Math.min(offset, Date.now())).toISOString();

    // Generate content for this version
    let versionContent: string;
    let diff: DiffLine[] = [];

    if (!hasContent) {
      // Generate placeholder content for empty documents
      const placeholders = [
        `# ${docTitle}\n\nThis is the initial draft of the document.\n\n## Section 1: General Provisions\n\nTBD\n\n## Section 2: Terms and Conditions\n\nTBD`,
        `# ${docTitle}\n\nThis is the initial draft of the document.\n\n## Section 1: General Provisions\n\nThe parties agree to the following terms and conditions.\n\n## Section 2: Terms and Conditions\n\nAll terms are subject to applicable law.\n\n## Section 3: Liability\n\nTBD`,
        `# ${docTitle}\n\nThis is the revised draft of the document.\n\n## Section 1: General Provisions\n\nThe parties hereby agree to the following terms and conditions governing their relationship.\n\n## Section 2: Terms and Conditions\n\nAll terms outlined herein are subject to applicable federal and state law.\n\n## Section 3: Liability\n\nNeither party shall be liable for indirect damages.\n\n## Section 4: Termination\n\nTBD`,
        `# ${docTitle}\n\nThis is the revised and annotated draft of the document.\n\n## Section 1: General Provisions\n\nThe parties hereby agree to the following terms and conditions governing their professional relationship.\n\n## Section 2: Terms and Conditions\n\nAll terms outlined herein are subject to applicable federal and state law. Modifications require written consent.\n\n## Section 3: Liability\n\nNeither party shall be liable for indirect, incidental, or consequential damages arising from this agreement.\n\n## Section 4: Termination\n\nEither party may terminate with 30 days written notice.\n\n## Section 5: Governing Law\n\nThis agreement shall be governed by the laws of the State of New York.`,
      ];
      versionContent = placeholders[Math.min(i, placeholders.length - 1)];
    } else {
      // Use actual document content, progressively building it up
      const linesPerVersion = Math.ceil(contentLines.length / numVersions);
      const endIdx = Math.min((i + 1) * linesPerVersion, contentLines.length);

      if (i === numVersions - 1) {
        // Last version = full content
        versionContent = contentLines.join("\n");
      } else {
        // Partial content up to this version
        versionContent = contentLines.slice(0, endIdx).join("\n");
      }
    }

    // Generate diff (compare with previous version)
    if (i === 0) {
      // First version - all content is "added"
      diff = versionContent.split("\n").map((line, idx) => ({
        type: "added" as const,
        content: line,
        lineNumber: idx + 1,
      }));
    } else {
      const prevContent = versions[i - 1].content;
      const prevLines = prevContent.split("\n");
      const currLines = versionContent.split("\n");
      const maxLen = Math.max(prevLines.length, currLines.length);

      for (let li = 0; li < maxLen; li++) {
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
        // skip unchanged lines for brevity
      }
    }

    // Only keep diff lines that have changes
    const meaningfulDiff = diff.filter((d) => d.type !== "unchanged").slice(0, 20);

    // Change summary
    const summaries: Record<ChangeType, string[]> = {
      Created: [
        `Document "${docTitle}" was created and uploaded`,
        `Initial version of "${docTitle}" created`,
      ],
      Modified: [
        `Key clauses updated in Section ${Math.min(i, 5)}`,
        `Payment terms and liability clauses revised`,
        `Termination conditions modified`,
        `Confidentiality provisions updated`,
      ],
      Annotated: [
        `Legal annotations added to sections ${i}-${i + 2}`,
        `Compliance notes appended to key provisions`,
        `Regulatory references added`,
      ],
      "Risk Updated": [
        `Risk assessment updated: ${i} new risks identified`,
        `Severity levels recalculated for existing risks`,
        `Mitigation suggestions added for high-risk clauses`,
      ],
      Translated: [
        `Document translated to Spanish for international review`,
        `Key provisions translated for cross-border compliance`,
        `Legal terminology localized for EU jurisdiction`,
      ],
    };

    const changeSummary = i === 0
      ? summaries.Created[i % summaries.Created.length]
      : summaries[changeType][i % summaries[changeType].length];

    versions.push({
      id: `v-${docId}-${versionNumber}`,
      versionNumber,
      timestamp,
      author,
      changeType,
      changeSummary,
      content: versionContent,
      diff: meaningfulDiff,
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

      const versions = generateMockVersions(
        document.id,
        document.title,
        document.content,
        document.createdAt,
        document.updatedAt
      );

      return NextResponse.json({ versions });
    }

    // Return summary stats across all documents
    const documents = await db.document.findMany({
      where: { userId: user.id },
      orderBy: { updatedAt: "desc" },
    });

    const totalDocuments = documents.length;
    // Each document gets 3-5 versions, estimate total
    const totalVersions = documents.reduce((acc, doc) => {
      const contentLines = doc.content.split("\n").filter((l) => l.trim().length > 0);
      const numVersions = Math.max(3, Math.min(5, Math.ceil(contentLines.length / 3) || 3));
      return acc + numVersions;
    }, 0);

    const latestUpdate =
      documents.length > 0 ? documents[0].updatedAt.toISOString() : null;

    // Count documents updated in last 7 days as "active edits"
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const activeEdits = documents.filter(
      (d) => d.updatedAt > sevenDaysAgo
    ).length;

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
