import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { randomUUID } from "crypto";
import { getZAI } from "@/lib/ai";

// ---------- GET: Return knowledge base articles, FAQs, and system status ----------
//
// Articles and FAQs are intentionally empty by default. The Help Center view
// shows a friendly empty state ("No articles available yet") and exposes the
// support-ticket form so users can still reach out. When a curated knowledge
// base is added in the future, it can be returned here without touching the UI.
//
// System status checks are real liveness probes against the database and the
// AI service so the dashboard reflects the actual state of the backend.

async function checkSystemStatus() {
  const checks: Array<{ name: string; status: "operational" | "degraded" | "down" }> = [];

  // Database check
  try {
    await db.user.count({ take: 1 });
    checks.push({ name: "Database", status: "operational" });
  } catch {
    checks.push({ name: "Database", status: "down" });
  }

  // AI engine check
  try {
    const zai = await getZAI();
    // Light-touch check: the SDK instance resolved and exposes the chat completions API
    const hasChatApi = typeof zai?.chat?.completions?.create === "function";
    checks.push({ name: "AI Engine", status: hasChatApi ? "operational" : "degraded" });
  } catch {
    checks.push({ name: "AI Engine", status: "down" });
  }

  // Document processing piggybacks on the DB + AI engine status
  const dbOk = checks.find((c) => c.name === "Database")?.status === "operational";
  const aiOk = checks.find((c) => c.name === "AI Engine")?.status === "operational";
  checks.push({
    name: "Document Processing",
    status: dbOk && aiOk ? "operational" : dbOk || aiOk ? "degraded" : "down",
  });

  // Search service depends on the DB
  checks.push({
    name: "Search Service",
    status: dbOk ? "operational" : "down",
  });

  // API gateway = this process, so it's up if we're responding
  checks.push({ name: "API Gateway", status: "operational" });

  // Storage piggybacks on the DB
  checks.push({
    name: "Storage",
    status: dbOk ? "operational" : "down",
  });

  return checks;
}

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Articles and FAQs intentionally empty until a real knowledge base exists.
    // The Help Center UI shows a proper empty state.
    const articles: Array<{
      id: string;
      title: string;
      description: string;
      readTime: string;
      category: string;
    }> = [];

    const faqs: Array<{ id: string; question: string; answer: string }> = [];

    // Real system status probes
    const systemStatus = await checkSystemStatus();

    return NextResponse.json({
      articles,
      faqs,
      systemStatus,
    });
  } catch (error) {
    console.error("Help GET error:", error);
    return NextResponse.json(
      { error: "Failed to fetch help data" },
      { status: 500 }
    );
  }
}

// ---------- POST: Submit a support ticket ----------

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { name, email, subject, message } = body as {
      name: string;
      email: string;
      subject: string;
      message: string;
    };

    if (!name?.trim() || !email?.trim() || !subject?.trim() || !message?.trim()) {
      return NextResponse.json(
        { error: "All fields are required" },
        { status: 400 }
      );
    }

    const ticketId = `TKT-${randomUUID().slice(0, 8).toUpperCase()}`;

    await db.historyItem.create({
      data: {
        userId: user.id,
        action: "support_ticket",
        title: `Support ticket: ${subject}`,
        meta: JSON.stringify({
          ticketId,
          name,
          email,
          subject,
          message,
          timestamp: new Date().toISOString(),
        }),
      },
    });

    return NextResponse.json({
      success: true,
      ticketId,
    });
  } catch (error) {
    console.error("Help POST error:", error);
    return NextResponse.json(
      { error: "Failed to submit support ticket" },
      { status: 500 }
    );
  }
}
