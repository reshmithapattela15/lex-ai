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

    const { query, category } = await req.json();

    if (!query) {
      return NextResponse.json({ error: "Search query required" }, { status: 400 });
    }

    const categoryContext = category ? ` Focus on ${category} law cases.` : "";
    const cases = await aiJSON(
      LEGAL_PROMPTS.CASE_SEARCH,
      `Find relevant case law for this query: "${query}"${categoryContext}\n\nProvide 5-8 relevant cases with real-sounding case names, courts, and citations.`
    );

    const caseList = Array.isArray(cases) ? cases : [];

    // Save cases to database
    const saved: Array<{
      id: string;
      createdAt: Date;
      userId: string | null;
      title: string;
      court: string;
      summary: string;
      judgement: string;
      citation: string;
      category: string;
      date: string | null;
      relatedCases: string;
    }> = [];
    for (const c of caseList) {
      const caseRecord = await db.caseLaw.create({
        data: {
          userId: user.id,
          title: (c as any).title || "Unknown Case",
          court: (c as any).court || "Unknown Court",
          summary: (c as any).summary || "",
          judgement: (c as any).judgement || "",
          citation: (c as any).citation || "",
          category: category || "general",
          date: (c as any).date || "",
          relatedCases: (c as any).relatedCases || "",
        },
      });
      saved.push(caseRecord);
    }

    await db.historyItem.create({
      data: {
        userId: user.id,
        action: "search",
        title: `Case search: ${query}`,
        meta: JSON.stringify({ count: saved.length, category }),
      },
    });

    return NextResponse.json({ cases: saved });
  } catch (error) {
    console.error("Case search error:", error);
    return NextResponse.json(
      { error: "Case search failed. Please try again." },
      { status: 500 }
    );
  }
}

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const cases = await db.caseLaw.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 20,
    });

    return NextResponse.json({ cases });
  } catch (error) {
    console.error("Get cases error:", error);
    return NextResponse.json({ error: "Failed to fetch cases" }, { status: 500 });
  }
}
