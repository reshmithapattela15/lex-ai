import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

type BookmarkType = "clause" | "term" | "case" | "notice";

interface BookmarkMeta {
  type?: BookmarkType;
  content?: string;
  [key: string]: unknown;
}

function parseType(meta: string, fallback: BookmarkType = "clause"): BookmarkType {
  try {
    const parsed = JSON.parse(meta || "{}") as BookmarkMeta;
    const t = parsed.type;
    if (
      t === "clause" ||
      t === "term" ||
      t === "case" ||
      t === "notice"
    ) {
      return t;
    }
  } catch {
    // ignore malformed JSON
  }
  return fallback;
}

function parseMeta(meta: string): BookmarkMeta {
  try {
    return JSON.parse(meta || "{}") as BookmarkMeta;
  } catch {
    return {};
  }
}

// GET - List all bookmarks for the current user
export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const typeFilter = searchParams.get("type");

    const items = await db.historyItem.findMany({
      where: {
        userId: user.id,
        action: "bookmark",
      },
      orderBy: { createdAt: "desc" },
      take: 500,
    });

    const bookmarks = items
      .map((item) => {
        const meta = parseMeta(item.meta);
        const type = parseType(item.meta);
        const content =
          typeof meta.content === "string" ? meta.content : "";
        return {
          id: item.id,
          type,
          title: item.title,
          content,
          meta,
          createdAt: item.createdAt,
        };
      })
      .filter((b) => !typeFilter || b.type === typeFilter);

    return NextResponse.json({ bookmarks });
  } catch (error) {
    console.error("Get bookmarks error:", error);
    return NextResponse.json(
      { error: "Failed to fetch bookmarks" },
      { status: 500 }
    );
  }
}

// POST - Create a new bookmark
export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { type, title, content, meta } = body as {
      type?: BookmarkType;
      title?: string;
      content?: string;
      meta?: Record<string, unknown>;
    };

    if (!title || typeof title !== "string" || !title.trim()) {
      return NextResponse.json(
        { error: "Title is required" },
        { status: 400 }
      );
    }

    const safeType: BookmarkType =
      type === "clause" ||
      type === "term" ||
      type === "case" ||
      type === "notice"
        ? type
        : "clause";

    const metaPayload: BookmarkMeta = {
      ...(meta || {}),
      type: safeType,
      content:
        typeof content === "string"
          ? content
          : typeof meta?.content === "string"
          ? (meta.content as string)
          : "",
    };

    const created = await db.historyItem.create({
      data: {
        userId: user.id,
        action: "bookmark",
        title: title.trim(),
        meta: JSON.stringify(metaPayload),
      },
    });

    const responseMeta = parseMeta(created.meta);

    return NextResponse.json({
      bookmark: {
        id: created.id,
        type: parseType(created.meta),
        title: created.title,
        content:
          typeof responseMeta.content === "string" ? responseMeta.content : "",
        meta: responseMeta,
        createdAt: created.createdAt,
      },
    });
  } catch (error) {
    console.error("Create bookmark error:", error);
    return NextResponse.json(
      { error: "Failed to create bookmark" },
      { status: 500 }
    );
  }
}

// DELETE - Delete a bookmark by id (must belong to user)
export async function DELETE(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const idFromQuery = searchParams.get("id");

    let id: string | undefined = idFromQuery || undefined;

    // If no id in query, try parsing from body
    if (!id) {
      try {
        const body = await req.json();
        if (body && typeof body.id === "string") {
          id = body.id;
        }
      } catch {
        // body may be empty
      }
    }

    if (!id) {
      return NextResponse.json(
        { error: "Bookmark id is required" },
        { status: 400 }
      );
    }

    // Verify ownership
    const existing = await db.historyItem.findUnique({ where: { id } });
    if (!existing || existing.userId !== user.id) {
      return NextResponse.json(
        { error: "Bookmark not found" },
        { status: 404 }
      );
    }

    if (existing.action !== "bookmark") {
      return NextResponse.json(
        { error: "Item is not a bookmark" },
        { status: 400 }
      );
    }

    await db.historyItem.delete({ where: { id } });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete bookmark error:", error);
    return NextResponse.json(
      { error: "Failed to delete bookmark" },
      { status: 500 }
    );
  }
}
