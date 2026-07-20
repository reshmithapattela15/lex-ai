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

    // Fetch documents with expiry dates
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

    // Create expiry events from documents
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

    // Mock court dates
    const courtDates = [
      {
        id: "court-1",
        title: "Hearing - Smith v. Johnson",
        date: `${year}-${String(month).padStart(2, "0")}-10`,
        time: "10:00 AM",
        type: "court" as const,
        description: "Civil suit hearing at District Court, Room 4B",
        documentId: null,
        documentTitle: null,
      },
      {
        id: "court-2",
        title: "Deposition - ABC Corp",
        date: `${year}-${String(month).padStart(2, "0")}-22`,
        time: "2:30 PM",
        type: "court" as const,
        description: "Deposition for ABC Corp vs. XYZ Ltd. at High Court",
        documentId: null,
        documentTitle: null,
      },
    ];

    // Mock custom reminders
    const customReminders = [
      {
        id: "reminder-1",
        title: "Review NDA Agreement",
        date: `${year}-${String(month).padStart(2, "0")}-15`,
        time: "9:00 AM",
        type: "custom" as const,
        description: "Quarterly review of non-disclosure agreements",
        documentId: null,
        documentTitle: null,
      },
      {
        id: "reminder-2",
        title: "File Tax Returns",
        date: `${year}-${String(month).padStart(2, "0")}-28`,
        time: null,
        type: "deadline" as const,
        description: "Deadline for filing quarterly tax returns",
        documentId: null,
        documentTitle: null,
      },
      {
        id: "reminder-3",
        title: "Client Meeting Prep",
        date: `${year}-${String(month).padStart(2, "0")}-05`,
        time: "11:00 AM",
        type: "custom" as const,
        description: "Prepare documents for the client meeting",
        documentId: null,
        documentTitle: null,
      },
    ];

    const allEvents = [...expiryEvents, ...courtDates, ...customReminders];

    // Also fetch all documents for the reminder dialog selector
    const allDocuments = await db.document.findMany({
      where: { userId: user.id },
      select: { id: true, title: true },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({
      events: allEvents,
      documents: allDocuments,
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

    // Store as a HistoryItem with action="reminder"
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

    // Only delete if it's a reminder-type HistoryItem
    if (id.startsWith("reminder-")) {
      // For mock reminders, just return success
      return NextResponse.json({ success: true });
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
