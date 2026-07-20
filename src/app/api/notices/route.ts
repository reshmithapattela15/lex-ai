import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { aiChat, LEGAL_PROMPTS } from "@/lib/ai";

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const {
      type,
      senderName,
      recipientName,
      recipientAddress,
      date,
      subject,
      issue,
    } = await req.json();

    if (!senderName || !recipientName || !issue) {
      return NextResponse.json(
        { error: "Sender, recipient, and issue are required" },
        { status: 400 }
      );
    }

    const prompt = `Generate a formal legal notice with the following details:
Type: ${type}
Sender: ${senderName}
Recipient: ${recipientName}
Recipient Address: ${recipientAddress || "Not provided"}
Date: ${date || new Date().toLocaleDateString()}
Subject: ${subject || "Legal Notice"}
Issue: ${issue}

Format it as a professional legal notice with proper headings, formal language, and a clear call to action. Include a formal closing.`;

    const content = await aiChat([
      { role: "system", content: LEGAL_PROMPTS.LEGAL_NOTICE },
      { role: "user", content: prompt },
    ]);

    const notice = await db.legalNotice.create({
      data: {
        userId: user.id,
        type: type || "general",
        senderName,
        recipientName,
        recipientAddress: recipientAddress || "",
        date: date || new Date().toISOString(),
        subject: subject || "Legal Notice",
        issue,
        content,
      },
    });

    await db.historyItem.create({
      data: {
        userId: user.id,
        action: "notice",
        title: `${type} notice to ${recipientName}`,
        meta: JSON.stringify({ noticeId: notice.id }),
      },
    });

    return NextResponse.json({ notice });
  } catch (error) {
    console.error("Notice generation error:", error);
    return NextResponse.json(
      { error: "Failed to generate notice. Please try again." },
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

    const notices = await db.legalNotice.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 20,
    });

    return NextResponse.json({ notices });
  } catch (error) {
    console.error("Get notices error:", error);
    return NextResponse.json({ error: "Failed to fetch notices" }, { status: 500 });
  }
}
