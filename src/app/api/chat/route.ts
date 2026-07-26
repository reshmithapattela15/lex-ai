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

    const { message, documentId, chatId } = await req.json();

    if (!message) {
      return NextResponse.json({ error: "Message required" }, { status: 400 });
    }

    // Get or create chat
    let chat = chatId
      ? await db.chat.findFirst({ where: { id: chatId, userId: user.id } })
      : null;

    if (!chat) {
      chat = await db.chat.create({
        data: {
          userId: user.id,
          title: message.slice(0, 50),
          documentId: documentId || null,
        },
      });
    }

    // Save user message
    await db.message.create({
      data: {
        chatId: chat.id,
        role: "user",
        content: message,
      },
    });

    // Build context from document if provided
    let context = "";
    if (documentId) {
      const doc = await db.document.findFirst({
        where: { id: documentId, userId: user.id },
      });
      if (doc) {
        context = `\n\nDocument context (${doc.title}):\n${doc.content?.slice(0, 4000) || "No content available"}`;
      }
    }

    // Get chat history
    const history = await db.message.findMany({
      where: { chatId: chat.id },
      orderBy: { createdAt: "asc" },
      take: 10,
    });

    const systemPrompt = context
  ? `${LEGAL_PROMPTS.CHAT}

An uploaded legal document is available below.

Use this document when the user's question is about it. Base document-specific claims only on this context. If the requested information is not present, clearly say that it was not found in the uploaded document.

${context}`
  : `${LEGAL_PROMPTS.CHAT}

No document is currently selected. Answer permitted general questions about law and the judiciary.`;

const messages = [
  {
    role: "system" as const,
    content: systemPrompt,
  },
  ...history.map((m) => ({
    role: m.role as "user" | "assistant",
    content: m.content,
  })),
];
    const response = await aiChat(messages);

    // Save assistant message
    await db.message.create({
      data: {
        chatId: chat.id,
        role: "assistant",
        content: response,
      },
    });

    // Create history entry
    await db.historyItem.create({
      data: {
        userId: user.id,
        action: "chat",
        title: message.slice(0, 60),
        meta: JSON.stringify({ chatId: chat.id }),
      },
    });

    return NextResponse.json({
      chatId: chat.id,
      response,
    });
  } catch (error) {
    console.error("Chat error:", error);
    return NextResponse.json(
      { error: "Chat failed. Please try again." },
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

    const { searchParams } = new URL(req.url);
    const chatId = searchParams.get("chatId");

    if (chatId) {
      const chat = await db.chat.findFirst({
        where: { id: chatId, userId: user.id },
        include: {
          messages: { orderBy: { createdAt: "asc" } },
        },
      });
      return NextResponse.json({ chat });
    }

    const chats = await db.chat.findMany({
      where: { userId: user.id },
      orderBy: { updatedAt: "desc" },
      take: 20,
    });

    return NextResponse.json({ chats });
  } catch (error) {
    console.error("Get chats error:", error);
    return NextResponse.json({ error: "Failed to fetch chats" }, { status: 500 });
  }
}
