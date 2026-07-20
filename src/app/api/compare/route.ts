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

    const { docAId, docBId } = await req.json();

    const [docA, docB] = await Promise.all([
      db.document.findFirst({ where: { id: docAId, userId: user.id } }),
      db.document.findFirst({ where: { id: docBId, userId: user.id } }),
    ]);

    if (!docA || !docB) {
      return NextResponse.json({ error: "Documents not found" }, { status: 404 });
    }

    const result = await aiJSON(
      LEGAL_PROMPTS.COMPARISON,
      `Compare these two contracts and identify differences:\n\nDOCUMENT A (${docA.title}):\n${docA.content?.slice(0, 3000) || "No content"}\n\nDOCUMENT B (${docB.title}):\n${docB.content?.slice(0, 3000) || "No content"}`
    );

    const comparison = await db.comparison.create({
      data: {
        userId: user.id,
        title: `${docA.title} vs ${docB.title}`,
        docAId: docA.id,
        docBId: docB.id,
        summary: (result as any).summary || "",
        differences: JSON.stringify((result as any).differences || []),
      },
    });

    await db.historyItem.create({
      data: {
        userId: user.id,
        action: "comparison",
        title: comparison.title,
        meta: JSON.stringify({ comparisonId: comparison.id }),
      },
    });

    await db.notification.create({
      data: {
        userId: user.id,
        type: "comparison",
        title: "Comparison complete",
        message: comparison.title,
      },
    });

    return NextResponse.json({
      comparison,
      differences: (result as any).differences || [],
      summary: (result as any).summary || "",
    });
  } catch (error) {
    console.error("Compare error:", error);
    return NextResponse.json(
      { error: "Comparison failed. Please try again." },
      { status: 500 }
    );
  }
}
