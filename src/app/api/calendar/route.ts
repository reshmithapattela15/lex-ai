import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { searchParams } = new URL(req.url);
    const year = parseInt(searchParams.get("year") || new Date().getFullYear().toString());
    const month = parseInt(searchParams.get("month") || (new Date().getMonth() + 1).toString());

    // Fetch documents with expiry dates — these are the only real events
    const documents = await db.document.findMany({
      where: {
        userId: user.id,
        expiryDate: { not: null },
      },
      select: {
        id: true,
        title: true,
        expiryDate: true,
        parties: true,
      },
    });

    const expiryEvents = documents
      .filter((doc) => doc.expiryDate)
      .map((doc) => ({
        id: `expiry-${doc.id}`,
        title: `${doc.title} Expiry`,
        date: doc.expiryDate!,
        time: null,
        type: "expiry" as const,
        description: `Contract "${doc.title}" expires on this date.${doc.parties ? ` Parties: ${doc.parties}` : ""}`,
        documentId: doc.id,
        documentTitle: doc.title,
      }));

    // Fetch user-created reminders (stored as HistoryItem with action="reminder")
    const reminderItems = await db.historyItem.findMany({
      where: { userId: user.id, action: "reminder" },
      orderBy: { createdAt: "desc" },
    });

    const customReminders = reminderItems
      .map((item) => {
        let meta: { date?: string; time?: string | null; type?: string; description?: string; documentId?: string | null } = {};
        try {
          meta = JSON.parse(item.meta || "{}");
        } catch {
          meta = {};
        }
        if (!meta.date) return null;
        return {
          id: item.id,
          title: item.title,
          date: meta.date,
          time: meta.time ?? null,
          type: (meta.type as "custom" | "deadline" | "court") || "custom",
          description: meta.description || "",
          documentId: meta.documentId || null,
          documentTitle: null as string | null,
        };
      })
      .filter((r): r is NonNullable<typeof r> => r !== null);

    const allEvents = [...expiryEvents, ...customReminders];

    // Fetch all documents for the reminder dialog selector
    const allDocuments = await db.document.findMany({
      where: { userId: user.id },
      select: { id: true, title: true },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({
      events: allEvents,
      documents: allDocuments,
      _filter: { year, month },
    });
  } catch (error) {
    console.error("Calendar API error:", error);
    return NextResponse.json({ error: "Failed to load calendar data" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const { title, date, time, type, description, documentId } = body;

    if (!title || !date || !type) {
      return NextResponse.json(
        { error: "Title, date, and type are required" },
        { status: 400 }
      );
    }

    const reminder = await db.historyItem.create({
      data: {
        userId: user.id,
        action: "reminder",
        title,
        meta: JSON.stringify({ date, time, type, description, documentId }),
      },
    });

    return NextResponse.json({
      reminder: {
        id: reminder.id,
        title,
        date,
        time,
        type,
        description,
        documentId,
        documentTitle: null,
      },
    });
  } catch (error) {
    console.error("Create reminder error:", error);
    return NextResponse.json({ error: "Failed to create reminder" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "Reminder ID is required" }, { status: 400 });
    }

    // Delete the user-created reminder HistoryItem.
    // Expiry events (`expiry-*` ids) are derived from Document.expiryDate and
    // cannot be deleted here — they disappear when the document is deleted or
    // its expiry date is cleared.
    if (id.startsWith("expiry-")) {
      return NextResponse.json(
        { error: "Expiry events cannot be deleted directly. Edit the document instead." },
        { status: 400 }
      );
    }

    await db.historyItem.deleteMany({
      where: {
        id,
        userId: user.id,
        action: "reminder",
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete reminder error:", error);
    return NextResponse.json({ error: "Failed to delete reminder" }, { status: 500 });
  }
}
