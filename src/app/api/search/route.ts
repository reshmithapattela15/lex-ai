import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const q = searchParams.get("q") || "";

    if (!q.trim()) {
      return NextResponse.json({ results: { documents: [], cases: [], chats: [], notices: [] } });
    }

    const [documents, cases, chats, notices] = await Promise.all([
      db.document.findMany({
        where: {
          userId: user.id,
          OR: [
            { title: { contains: q } },
            { fileName: { contains: q } },
            { content: { contains: q } },
            { docType: { contains: q } },
            { parties: { contains: q } },
          ],
        },
        take: 10,
        orderBy: { createdAt: "desc" },
      }),
      db.caseLaw.findMany({
        where: {
          userId: user.id,
          OR: [
            { title: { contains: q } },
            { court: { contains: q } },
            { summary: { contains: q } },
            { citation: { contains: q } },
            { category: { contains: q } },
          ],
        },
        take: 10,
        orderBy: { createdAt: "desc" },
      }),
      db.chat.findMany({
        where: {
          userId: user.id,
          title: { contains: q },
        },
        take: 10,
        orderBy: { updatedAt: "desc" },
      }),
      db.legalNotice.findMany({
        where: {
          userId: user.id,
          OR: [
            { recipientName: { contains: q } },
            { subject: { contains: q } },
            { type: { contains: q } },
            { issue: { contains: q } },
          ],
        },
        take: 10,
        orderBy: { createdAt: "desc" },
      }),
    ]);

    return NextResponse.json({
      results: {
        documents,
        cases,
        chats,
        notices,
      },
    });
  } catch (error) {
    console.error("Search error:", error);
    return NextResponse.json({ error: "Search failed" }, { status: 500 });
  }
}
