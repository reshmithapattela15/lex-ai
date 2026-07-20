import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";

// ---------- Types ----------
interface SharedWith {
  id: string;
  name: string;
  email: string;
  avatar: string;
  permission: "full_access" | "can_edit" | "can_view";
}

interface SharedDocument {
  id: string;
  title: string;
  fileType: string;
  icon: string;
  sharedWith: SharedWith[];
  publicLink: boolean;
  linkExpiry: string | null;
  createdAt: string;
  updatedAt: string;
}

interface ShareActivity {
  id: string;
  action: string;
  actor: string;
  target: string;
  documentTitle: string;
  timestamp: string;
  icon: string;
}

// Permission metadata stored on a share HistoryItem looks like:
// { type: "share" | "public_link" | "revoke" | "permission", documentId, documentTitle,
//   shareWith?: { name, email, permission }, publicLink?: boolean, linkExpiry?: string|null }

function parseShareMeta(raw: string): Record<string, any> {
  try {
    return JSON.parse(raw || "{}");
  } catch {
    return {};
  }
}

function initialsFromEmail(email: string): string {
  return email.slice(0, 2).toUpperCase();
}

function nameFromEmail(email: string): string {
  return email.split("@")[0].replace(/[._-]+/g, " ");
}

// Rebuild the current shared-document list from the user's share HistoryItems.
// This is the single source of truth — no in-memory mock state.
async function buildSharedDocuments(userId: string): Promise<SharedDocument[]> {
  const shareEvents = await db.historyItem.findMany({
    where: { userId, action: "share" },
    orderBy: { createdAt: "asc" },
  });

  const byDoc = new Map<string, SharedDocument>();

  for (const event of shareEvents) {
    const meta = parseShareMeta(event.meta);
    const docId = meta.documentId || `doc-${event.id}`;
    const docTitle = meta.documentTitle || event.title || "Untitled document";

    let doc = byDoc.get(docId);
    if (!doc) {
      doc = {
        id: docId,
        title: docTitle,
        fileType: meta.fileType || "PDF",
        icon: "FileText",
        sharedWith: [],
        publicLink: false,
        linkExpiry: null,
        createdAt: event.createdAt.toISOString(),
        updatedAt: event.createdAt.toISOString(),
      };
      byDoc.set(docId, doc);
    }

    doc.updatedAt = event.createdAt.toISOString();

    if (meta.type === "share" && meta.shareWith) {
      const email: string = meta.shareWith.email || "";
      const existingIdx = doc.sharedWith.findIndex(
        (s) => s.email.toLowerCase() === email.toLowerCase()
      );
      const entry: SharedWith = {
        id: `${docId}-${email}`,
        name: meta.shareWith.name || nameFromEmail(email),
        email,
        avatar: initialsFromEmail(email),
        permission: meta.shareWith.permission || "can_view",
      };
      if (existingIdx >= 0) {
        doc.sharedWith[existingIdx] = entry;
      } else {
        doc.sharedWith.push(entry);
      }
    }

    if (meta.type === "public_link") {
      doc.publicLink = Boolean(meta.publicLink);
      doc.linkExpiry = meta.linkExpiry ?? null;
    }

    if (meta.type === "revoke_user" && meta.email) {
      doc.sharedWith = doc.sharedWith.filter(
        (s) => s.email.toLowerCase() !== String(meta.email).toLowerCase()
      );
    }

    if (meta.type === "revoke_all") {
      // Drop the document entirely from the active list
      byDoc.delete(docId);
    }
  }

  // Return newest-updated first, excluding any docs with no remaining access
  return Array.from(byDoc.values())
    .filter((d) => d.sharedWith.length > 0 || d.publicLink)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

async function buildShareActivities(userId: string): Promise<ShareActivity[]> {
  const shareEvents = await db.historyItem.findMany({
    where: { userId, action: "share" },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  return shareEvents.map((event) => {
    const meta = parseShareMeta(event.meta);
    let action = "shared";
    let icon = "share";
    let target = "";

    switch (meta.type) {
      case "public_link":
        action = meta.publicLink ? "public_link_created" : "public_link_disabled";
        icon = meta.publicLink ? "link" : "link-off";
        break;
      case "revoke_user":
        action = "access_revoked";
        icon = "x-circle";
        target = meta.email || "";
        break;
      case "revoke_all":
        action = "access_revoked";
        icon = "x-circle";
        target = "all users";
        break;
      case "permission":
        action = "permission_changed";
        icon = "shield";
        target = meta.target || "";
        break;
      case "share":
      default:
        action = "shared";
        icon = "share";
        target = meta.shareWith?.email || "";
        break;
    }

    return {
      id: event.id,
      action,
      actor: event.title?.includes("You") ? "You" : (meta.actor || "You"),
      target,
      documentTitle: meta.documentTitle || event.title || "Untitled document",
      timestamp: event.createdAt.toISOString(),
      icon,
    };
  });
}

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const [documents, activities] = await Promise.all([
      buildSharedDocuments(user.id),
      buildShareActivities(user.id),
    ]);

    const sharedDocsCount = documents.length;
    const activeLinksCount = documents.filter((d) => d.publicLink).length;
    const teamAccessCount = documents.reduce(
      (acc, d) => acc + d.sharedWith.length,
      0
    );
    const externalSharesCount = documents.reduce(
      (acc, d) =>
        acc +
        d.sharedWith.filter((s) => !s.email.endsWith("@lexai.com")).length,
      0
    );

    return NextResponse.json({
      documents,
      activities,
      stats: {
        sharedDocsCount,
        activeLinksCount,
        teamAccessCount,
        externalSharesCount,
      },
    });
  } catch (error) {
    console.error("Shares GET error:", error);
    return NextResponse.json(
      { error: "Failed to fetch shares data" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const {
      documentTitle,
      fileType,
      shareWithEmail,
      permission,
      message,
      publicLink,
      linkExpiry,
    } = await req.json();

    if (!documentTitle) {
      return NextResponse.json(
        { error: "Document title is required" },
        { status: 400 }
      );
    }

    const shareWith = shareWithEmail
      ? {
          name: nameFromEmail(shareWithEmail),
          email: shareWithEmail,
          permission: permission || "can_view",
        }
      : null;

    const event = await db.historyItem.create({
      data: {
        userId: user.id,
        action: "share",
        title: shareWithEmail
          ? `Shared "${documentTitle}" with ${shareWithEmail}`
          : `Created public link for "${documentTitle}"`,
        meta: JSON.stringify({
          type: shareWithEmail ? "share" : "public_link",
          documentId: `doc-${Date.now()}`,
          documentTitle,
          fileType: fileType || "PDF",
          shareWith,
          publicLink: publicLink || false,
          linkExpiry: linkExpiry || null,
          message: message || "",
          actor: user.name || user.email,
          timestamp: new Date().toISOString(),
        }),
      },
    });

    // Rebuild the affected document from the event log so we can return it
    const newShare: SharedDocument = {
      id: `doc-${Date.now()}`,
      title: documentTitle,
      fileType: fileType || "PDF",
      icon: "FileText",
      sharedWith: shareWith
        ? [
            {
              id: `doc-${Date.now()}-${shareWith.email}`,
              name: shareWith.name,
              email: shareWith.email,
              avatar: initialsFromEmail(shareWith.email),
              permission: shareWith.permission,
            },
          ]
        : [],
      publicLink: publicLink || false,
      linkExpiry: linkExpiry || null,
      createdAt: event.createdAt.toISOString(),
      updatedAt: event.createdAt.toISOString(),
    };

    return NextResponse.json({
      success: true,
      document: newShare,
    });
  } catch (error) {
    console.error("Shares POST error:", error);
    return NextResponse.json(
      { error: "Failed to share document" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { documentId, documentTitle, publicLink, userId: targetUserId, permission } = await req.json();

    if (!documentId) {
      return NextResponse.json(
        { error: "Document ID is required" },
        { status: 400 }
      );
    }

    // Update public link toggle
    if (typeof publicLink === "boolean") {
      const event = await db.historyItem.create({
        data: {
          userId: user.id,
          action: "share",
          title: `${publicLink ? "Enabled" : "Disabled"} public link for "${documentTitle || "document"}"`,
          meta: JSON.stringify({
            type: "public_link",
            documentId,
            documentTitle: documentTitle || "Untitled document",
            publicLink,
            actor: user.name || user.email,
            timestamp: new Date().toISOString(),
          }),
        },
      });

      return NextResponse.json({
        success: true,
        eventId: event.id,
      });
    }

    // Update permission for a specific user
    if (targetUserId && permission) {
      // targetUserId is encoded as `${docId}-${email}`
      const email = targetUserId.includes("-")
        ? targetIdToEmail(targetUserId)
        : targetUserId;

      const event = await db.historyItem.create({
        data: {
          userId: user.id,
          action: "share",
          title: `Changed permission for ${email} to ${permission.replace("_", " ")}`,
          meta: JSON.stringify({
            type: "permission",
            documentId,
            documentTitle: documentTitle || "Untitled document",
            target: `${email} to ${permission.replace("_", " ")}`,
            actor: user.name || user.email,
            timestamp: new Date().toISOString(),
          }),
        },
      });

      return NextResponse.json({
        success: true,
        eventId: event.id,
      });
    }

    return NextResponse.json({ error: "No update specified" }, { status: 400 });
  } catch (error) {
    console.error("Shares PATCH error:", error);
    return NextResponse.json(
      { error: "Failed to update share settings" },
      { status: 500 }
    );
  }
}

function targetIdToEmail(targetUserId: string): string {
  // Encoded as `${docId}-${email}`; everything after the last dash-segment that
  // contains "@" is the email.
  const atIdx = targetUserId.lastIndexOf("@");
  if (atIdx === -1) return targetUserId;
  // Walk back to the preceding "-"
  let dashIdx = targetUserId.lastIndexOf("-", atIdx);
  if (dashIdx === -1) return targetUserId;
  return targetUserId.slice(dashIdx + 1);
}

export async function DELETE(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { documentId, documentTitle, userId: targetUserId } = await req.json();

    if (!documentId) {
      return NextResponse.json(
        { error: "Document ID is required" },
        { status: 400 }
      );
    }

    if (targetUserId) {
      const email = targetIdToEmail(targetUserId);
      await db.historyItem.create({
        data: {
          userId: user.id,
          action: "share",
          title: `Revoked access for ${email} on "${documentTitle || "document"}"`,
          meta: JSON.stringify({
            type: "revoke_user",
            documentId,
            documentTitle: documentTitle || "Untitled document",
            email,
            actor: user.name || user.email,
            timestamp: new Date().toISOString(),
          }),
        },
      });
    } else {
      await db.historyItem.create({
        data: {
          userId: user.id,
          action: "share",
          title: `Revoked all access for "${documentTitle || "document"}"`,
          meta: JSON.stringify({
            type: "revoke_all",
            documentId,
            documentTitle: documentTitle || "Untitled document",
            actor: user.name || user.email,
            timestamp: new Date().toISOString(),
          }),
        },
      });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Shares DELETE error:", error);
    return NextResponse.json(
      { error: "Failed to revoke access" },
      { status: 500 }
    );
  }
}
