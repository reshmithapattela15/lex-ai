import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { randomUUID } from "crypto";
import { getGemini } from "@/lib/ai";

type ServiceStatus = {
  name: string;
  status: "operational" | "degraded" | "down";
};

async function checkSystemStatus(): Promise<ServiceStatus[]> {
  const checks: ServiceStatus[] = [];

  // Database status
  try {
    await db.user.count();

    checks.push({
      name: "Database",
      status: "operational",
    });
  } catch (error) {
    console.error("Database status check failed:", error);

    checks.push({
      name: "Database",
      status: "down",
    });
  }

  // Gemini configuration status
  try {
    const gemini = getGemini();

    const hasGeminiAPI =
      typeof gemini?.models?.generateContent === "function";

    checks.push({
      name: "AI Engine",
      status: hasGeminiAPI ? "operational" : "degraded",
    });
  } catch (error) {
    console.error("Gemini status check failed:", error);

    checks.push({
      name: "AI Engine",
      status: "down",
    });
  }

  const databaseOperational =
    checks.find((check) => check.name === "Database")?.status ===
    "operational";

  const aiOperational =
    checks.find((check) => check.name === "AI Engine")?.status ===
    "operational";

  checks.push({
    name: "Document Processing",
    status:
      databaseOperational && aiOperational
        ? "operational"
        : databaseOperational || aiOperational
          ? "degraded"
          : "down",
  });

  checks.push({
    name: "Search Service",
    status: databaseOperational ? "operational" : "down",
  });

  checks.push({
    name: "API Gateway",
    status: "operational",
  });

  checks.push({
    name: "Storage",
    status: databaseOperational ? "operational" : "down",
  });

  return checks;
}

export async function GET() {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const articles: Array<{
      id: string;
      title: string;
      description: string;
      readTime: string;
      category: string;
    }> = [];

    const faqs: Array<{
      id: string;
      question: string;
      answer: string;
    }> = [];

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

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const body = await request.json();

    const { name, email, subject, message } = body as {
      name?: string;
      email?: string;
      subject?: string;
      message?: string;
    };

    if (
      !name?.trim() ||
      !email?.trim() ||
      !subject?.trim() ||
      !message?.trim()
    ) {
      return NextResponse.json(
        { error: "All fields are required" },
        { status: 400 }
      );
    }

    const emailIsValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
      email.trim()
    );

    if (!emailIsValid) {
      return NextResponse.json(
        { error: "Enter a valid email address" },
        { status: 400 }
      );
    }

    if (subject.trim().length > 200 || message.trim().length > 5000) {
      return NextResponse.json(
        { error: "The subject or message is too long" },
        { status: 400 }
      );
    }

    const ticketId = `TKT-${randomUUID()
      .slice(0, 8)
      .toUpperCase()}`;

    await db.historyItem.create({
      data: {
        userId: user.id,
        action: "support_ticket",
        title: `Support ticket: ${subject.trim()}`,
        meta: JSON.stringify({
          ticketId,
          name: name.trim(),
          email: email.trim(),
          subject: subject.trim(),
          message: message.trim(),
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