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
    const type = searchParams.get("type");
    const read = searchParams.get("read");

    const where: { userId: string; type?: string; read?: boolean } = { userId: user.id };

    if (type) {
      where.type = type;
    }
    if (read !== null) {
      where.read = read === "true";
    }

    const notifications = await db.notification.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: 50,
    });

    return NextResponse.json({ notifications });
  } catch (error) {
    console.error("Notifications error:", error);
    return NextResponse.json({ error: "Failed to fetch notifications" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id, read, action } = await req.json();

    // Delete individual notification
    if (action === "delete" && id) {
      // Verify ownership
      const notif = await db.notification.findUnique({ where: { id } });
      if (!notif || notif.userId !== user.id) {
        return NextResponse.json({ error: "Not found" }, { status: 404 });
      }
      await db.notification.delete({ where: { id } });
      return NextResponse.json({ success: true });
    }

    // Mark all as read
    if (id === "all") {
      await db.notification.updateMany({
        where: { userId: user.id },
        data: { read: true },
      });
      return NextResponse.json({ success: true });
    }

    // Mark single as read/unread
    if (id) {
      const notif = await db.notification.findUnique({ where: { id } });
      if (!notif || notif.userId !== user.id) {
        return NextResponse.json({ error: "Not found" }, { status: 404 });
      }
      await db.notification.update({
        where: { id },
        data: { read: read ?? true },
      });
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  } catch (error) {
    console.error("Update notification error:", error);
    return NextResponse.json({ error: "Failed to update notification" }, { status: 500 });
  }
}

export async function DELETE() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await db.notification.deleteMany({
      where: { userId: user.id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Clear notifications error:", error);
    return NextResponse.json({ error: "Failed to clear notifications" }, { status: 500 });
  }
}
