import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    let settings = await db.settings.findUnique({
      where: { userId: user.id },
    });

    if (!settings) {
      settings = await db.settings.create({
        data: { userId: user.id },
      });
    }

    return NextResponse.json({ settings, user });
  } catch (error) {
    console.error("Get settings error:", error);
    return NextResponse.json({ error: "Failed to fetch settings" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const updates = await req.json();

    let settings = await db.settings.findUnique({
      where: { userId: user.id },
    });

    if (!settings) {
      settings = await db.settings.create({
        data: { userId: user.id, ...updates },
      });
    } else {
      settings = await db.settings.update({
        where: { userId: user.id },
        data: updates,
      });
    }

    return NextResponse.json({ settings });
  } catch (error) {
    console.error("Update settings error:", error);
    return NextResponse.json({ error: "Failed to update settings" }, { status: 500 });
  }
}
