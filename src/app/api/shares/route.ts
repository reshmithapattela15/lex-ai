import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";

// Mock data types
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

// Mock data
const initialSharedDocuments: SharedDocument[] = [
  {
    id: "s1",
    title: "NDA_Agreement.pdf",
    fileType: "PDF",
    icon: "FileText",
    sharedWith: [
      { id: "u1", name: "Sarah Mitchell", email: "sarah@lexai.com", avatar: "SM", permission: "full_access" },
      { id: "u2", name: "John Carter", email: "john@lawfirm.com", avatar: "JC", permission: "can_edit" },
      { id: "u3", name: "Emily Rodriguez", email: "emily@lexai.com", avatar: "ER", permission: "can_view" },
    ],
    publicLink: true,
    linkExpiry: new Date(Date.now() + 1000 * 60 * 60 * 24 * 7).toISOString(),
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
    updatedAt: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
  },
  {
    id: "s2",
    title: "Employment_Contract.docx",
    fileType: "DOCX",
    icon: "FileText",
    sharedWith: [
      { id: "u4", name: "Mike Chen", email: "mike@lexai.com", avatar: "MC", permission: "can_edit" },
      { id: "u2", name: "John Carter", email: "john@lawfirm.com", avatar: "JC", permission: "can_view" },
    ],
    publicLink: false,
    linkExpiry: null,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
    updatedAt: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(),
  },
  {
    id: "s3",
    title: "Service_Agreement.pdf",
    fileType: "PDF",
    icon: "FileText",
    sharedWith: [
      { id: "u1", name: "Sarah Mitchell", email: "sarah@lexai.com", avatar: "SM", permission: "full_access" },
    ],
    publicLink: true,
    linkExpiry: null,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString(),
    updatedAt: new Date(Date.now() - 1000 * 60 * 60 * 12).toISOString(),
  },
  {
    id: "s4",
    title: "Partnership_Deed.pdf",
    fileType: "PDF",
    icon: "FileText",
    sharedWith: [
      { id: "u5", name: "Alex Thompson", email: "alex@external.com", avatar: "AT", permission: "can_view" },
      { id: "u6", name: "Diana Patel", email: "diana@partner.com", avatar: "DP", permission: "can_view" },
      { id: "u3", name: "Emily Rodriguez", email: "emily@lexai.com", avatar: "ER", permission: "can_edit" },
      { id: "u4", name: "Mike Chen", email: "mike@lexai.com", avatar: "MC", permission: "full_access" },
    ],
    publicLink: true,
    linkExpiry: new Date(Date.now() + 1000 * 60 * 60 * 24 * 3).toISOString(),
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 72).toISOString(),
    updatedAt: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
  },
  {
    id: "s5",
    title: "Lease_Agreement_2024.pdf",
    fileType: "PDF",
    icon: "FileText",
    sharedWith: [
      { id: "u2", name: "John Carter", email: "john@lawfirm.com", avatar: "JC", permission: "can_edit" },
    ],
    publicLink: false,
    linkExpiry: null,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 96).toISOString(),
    updatedAt: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString(),
  },
];

const initialActivities: ShareActivity[] = [
  {
    id: "a1",
    action: "shared",
    actor: "You",
    target: "sarah@lexai.com",
    documentTitle: "NDA_Agreement.pdf",
    timestamp: new Date(Date.now() - 1000 * 60 * 5).toISOString(),
    icon: "share",
  },
  {
    id: "a2",
    action: "viewed",
    actor: "Alex",
    target: "",
    documentTitle: "Employment_Contract.docx",
    timestamp: new Date(Date.now() - 1000 * 60 * 15).toISOString(),
    icon: "eye",
  },
  {
    id: "a3",
    action: "public_link_created",
    actor: "You",
    target: "",
    documentTitle: "Service_Agreement.pdf",
    timestamp: new Date(Date.now() - 1000 * 60 * 45).toISOString(),
    icon: "link",
  },
  {
    id: "a4",
    action: "shared",
    actor: "You",
    target: "john@lawfirm.com",
    documentTitle: "Partnership_Deed.pdf",
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
    icon: "share",
  },
  {
    id: "a5",
    action: "permission_changed",
    actor: "You",
    target: "mike@lexai.com to Full Access",
    documentTitle: "Partnership_Deed.pdf",
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 3).toISOString(),
    icon: "shield",
  },
  {
    id: "a6",
    action: "access_revoked",
    actor: "You",
    target: "old@partner.com",
    documentTitle: "Lease_Agreement_2024.pdf",
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 6).toISOString(),
    icon: "x-circle",
  },
  {
    id: "a7",
    action: "downloaded",
    actor: "Emily",
    target: "",
    documentTitle: "NDA_Agreement.pdf",
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 8).toISOString(),
    icon: "download",
  },
  {
    id: "a8",
    action: "public_link_created",
    actor: "You",
    target: "",
    documentTitle: "Partnership_Deed.pdf",
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 12).toISOString(),
    icon: "link",
  },
];

// In-memory store
let sharedDocuments = [...initialSharedDocuments];
let activities = [...initialActivities];

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const sharedDocsCount = sharedDocuments.length;
    const activeLinksCount = sharedDocuments.filter((d) => d.publicLink).length;
    const teamAccessCount = sharedDocuments.reduce(
      (acc, d) => acc + d.sharedWith.filter((s) => !s.email.includes("external") && !s.email.includes("partner")).length,
      0
    );
    const externalSharesCount = sharedDocuments.reduce(
      (acc, d) => acc + d.sharedWith.filter((s) => s.email.includes("external") || s.email.includes("partner")).length,
      0
    );

    return NextResponse.json({
      documents: sharedDocuments,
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

    const { documentTitle, fileType, shareWithEmail, permission, message, publicLink, linkExpiry } = await req.json();

    if (!documentTitle) {
      return NextResponse.json(
        { error: "Document title is required" },
        { status: 400 }
      );
    }

    const newShare: SharedDocument = {
      id: `s${Date.now()}`,
      title: documentTitle,
      fileType: fileType || "PDF",
      icon: "FileText",
      sharedWith: shareWithEmail
        ? [
            {
              id: `u${Date.now()}`,
              name: shareWithEmail.split("@")[0],
              email: shareWithEmail,
              avatar: shareWithEmail.slice(0, 2).toUpperCase(),
              permission: permission || "can_view",
            },
          ]
        : [],
      publicLink: publicLink || false,
      linkExpiry: linkExpiry || null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    sharedDocuments.unshift(newShare);

    // Add activity
    activities.unshift({
      id: `a${Date.now()}`,
      action: shareWithEmail ? "shared" : "public_link_created",
      actor: user.name || "You",
      target: shareWithEmail || "",
      documentTitle,
      timestamp: new Date().toISOString(),
      icon: shareWithEmail ? "share" : "link",
    });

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

    const { documentId, publicLink, userId: targetUserId, permission } = await req.json();

    if (!documentId) {
      return NextResponse.json(
        { error: "Document ID is required" },
        { status: 400 }
      );
    }

    const docIndex = sharedDocuments.findIndex((d) => d.id === documentId);
    if (docIndex === -1) {
      return NextResponse.json(
        { error: "Document not found" },
        { status: 404 }
      );
    }

    // Update public link toggle
    if (typeof publicLink === "boolean") {
      sharedDocuments[docIndex] = {
        ...sharedDocuments[docIndex],
        publicLink,
        updatedAt: new Date().toISOString(),
      };

      activities.unshift({
        id: `a${Date.now()}`,
        action: publicLink ? "public_link_created" : "public_link_disabled",
        actor: user.name || "You",
        target: "",
        documentTitle: sharedDocuments[docIndex].title,
        timestamp: new Date().toISOString(),
        icon: publicLink ? "link" : "link-off",
      });
    }

    // Update permission for a specific user
    if (targetUserId && permission) {
      const userIndex = sharedDocuments[docIndex].sharedWith.findIndex(
        (s) => s.id === targetUserId
      );
      if (userIndex !== -1) {
        const oldPermission = sharedDocuments[docIndex].sharedWith[userIndex].permission;
        sharedDocuments[docIndex].sharedWith[userIndex].permission = permission;
        sharedDocuments[docIndex].updatedAt = new Date().toISOString();

        activities.unshift({
          id: `a${Date.now() + 1}`,
          action: "permission_changed",
          actor: user.name || "You",
          target: `${sharedDocuments[docIndex].sharedWith[userIndex].email} to ${permission.replace("_", " ")}`,
          documentTitle: sharedDocuments[docIndex].title,
          timestamp: new Date().toISOString(),
          icon: "shield",
        });
      }
    }

    return NextResponse.json({
      success: true,
      document: sharedDocuments[docIndex],
    });
  } catch (error) {
    console.error("Shares PATCH error:", error);
    return NextResponse.json(
      { error: "Failed to update share settings" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { documentId, userId: targetUserId } = await req.json();

    if (!documentId) {
      return NextResponse.json(
        { error: "Document ID is required" },
        { status: 400 }
      );
    }

    const docIndex = sharedDocuments.findIndex((d) => d.id === documentId);
    if (docIndex === -1) {
      return NextResponse.json(
        { error: "Document not found" },
        { status: 404 }
      );
    }

    if (targetUserId) {
      // Revoke access for specific user
      const targetUser = sharedDocuments[docIndex].sharedWith.find(
        (s) => s.id === targetUserId
      );
      if (targetUser) {
        sharedDocuments[docIndex].sharedWith = sharedDocuments[
          docIndex
        ].sharedWith.filter((s) => s.id !== targetUserId);
        sharedDocuments[docIndex].updatedAt = new Date().toISOString();

        activities.unshift({
          id: `a${Date.now()}`,
          action: "access_revoked",
          actor: user.name || "You",
          target: targetUser.email,
          documentTitle: sharedDocuments[docIndex].title,
          timestamp: new Date().toISOString(),
          icon: "x-circle",
        });
      }
    } else {
      // Revoke all access / remove entire shared document
      const removed = sharedDocuments[docIndex];
      sharedDocuments = sharedDocuments.filter((d) => d.id !== documentId);

      activities.unshift({
        id: `a${Date.now()}`,
        action: "access_revoked",
        actor: user.name || "You",
        target: "all users",
        documentTitle: removed.title,
        timestamp: new Date().toISOString(),
        icon: "x-circle",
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
