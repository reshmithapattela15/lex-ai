import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";

// ---------- Types ----------
interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: "Admin" | "Editor" | "Viewer";
  status: "Active" | "Invited" | "Inactive";
  lastActive: string;
  avatar: string;
}

interface ActivityItem {
  id: string;
  user: string;
  action: string;
  target: string;
  timestamp: string;
  icon: string;
}

// Member metadata is stored on HistoryItems with action="team".
// Meta shape: { type: "invite"|"role_change"|"remove", email, role?, from?, to?, actor, timestamp }
function parseTeamMeta(raw: string): Record<string, any> {
  try {
    return JSON.parse(raw || "{}");
  } catch {
    return {};
  }
}

function nameFromEmail(email: string): string {
  return email
    .split("@")[0]
    .replace(/[._-]+/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function initialsFromEmail(email: string): string {
  return email.slice(0, 2).toUpperCase();
}

// Rebuild the current team roster from the user's team HistoryItems.
// This is the single source of truth — no in-memory mock state.
async function buildTeamMembers(userId: string): Promise<TeamMember[]> {
  const teamEvents = await db.historyItem.findMany({
    where: { userId, action: "team" },
    orderBy: { createdAt: "asc" },
  });

  const byEmail = new Map<string, TeamMember>();

  for (const event of teamEvents) {
    const meta = parseTeamMeta(event.meta);
    const email = meta.email as string | undefined;
    if (!email) continue;

    if (meta.type === "invite" || meta.type === "role_change") {
      const role = (meta.to || meta.role || "Viewer") as TeamMember["role"];
      const existing = byEmail.get(email.toLowerCase());
      if (existing) {
        existing.role = role;
        existing.lastActive = event.createdAt.toISOString();
      } else {
        byEmail.set(email.toLowerCase(), {
          id: `member-${email.toLowerCase()}`,
          name: nameFromEmail(email),
          email,
          role,
          status: "Invited",
          lastActive: event.createdAt.toISOString(),
          avatar: initialsFromEmail(email),
        });
      }
    }

    if (meta.type === "remove") {
      byEmail.delete(email.toLowerCase());
    }
  }

  return Array.from(byEmail.values());
}

async function buildTeamActivity(userId: string): Promise<ActivityItem[]> {
  const teamEvents = await db.historyItem.findMany({
    where: { userId, action: "team" },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  return teamEvents.map((event) => {
    const meta = parseTeamMeta(event.meta);
    let action = "invited";
    let icon = "invite";
    let target = "";

    switch (meta.type) {
      case "role_change":
        action = "changed role of";
        icon = "role";
        target = `${meta.email} from ${meta.from || "—"} to ${meta.to || "—"}`;
        break;
      case "remove":
        action = "removed";
        icon = "remove";
        target = `${meta.email} from the team`;
        break;
      case "invite":
      default:
        action = "invited";
        icon = "invite";
        target = `${meta.email} to the team as ${meta.role || "Viewer"}`;
        break;
    }

    return {
      id: event.id,
      user: meta.actor || "You",
      action,
      target,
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

    const [members, activity] = await Promise.all([
      buildTeamMembers(user.id),
      buildTeamActivity(user.id),
    ]);

    const activeMembers = members.filter((m) => m.status === "Active").length;
    const pendingInvites = members.filter((m) => m.status === "Invited").length;
    // Real count of documents shared via the shares log, if any
    const documentsShared = await db.historyItem.count({
      where: { userId: user.id, action: "share" },
    });
    const activityThisWeek = activity.filter(
      (a) => Date.now() - new Date(a.timestamp).getTime() < 1000 * 60 * 60 * 24 * 7
    ).length;

    return NextResponse.json({
      members,
      activity,
      stats: {
        activeMembers,
        pendingInvites,
        documentsShared,
        activityThisWeek,
      },
      plan: user.plan || "free",
    });
  } catch (error) {
    console.error("Team GET error:", error);
    return NextResponse.json(
      { error: "Failed to fetch team data" },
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

    const { email, role, message } = await req.json();

    if (!email || !role) {
      return NextResponse.json(
        { error: "Email and role are required" },
        { status: 400 }
      );
    }

    // Check if already a member
    const existing = await buildTeamMembers(user.id);
    if (existing.some((m) => m.email.toLowerCase() === email.toLowerCase())) {
      return NextResponse.json(
        { error: "This email is already on the team" },
        { status: 400 }
      );
    }

    const event = await db.historyItem.create({
      data: {
        userId: user.id,
        action: "team",
        title: `Invited ${email} to the team as ${role}`,
        meta: JSON.stringify({
          type: "invite",
          email,
          role,
          message: message || "",
          actor: user.name || user.email,
          timestamp: new Date().toISOString(),
        }),
      },
    });

    const newMember: TeamMember = {
      id: `member-${email.toLowerCase()}`,
      name: nameFromEmail(email),
      email,
      role: role as "Admin" | "Editor" | "Viewer",
      status: "Invited",
      lastActive: event.createdAt.toISOString(),
      avatar: initialsFromEmail(email),
    };

    return NextResponse.json({
      success: true,
      member: newMember,
    });
  } catch (error) {
    console.error("Team POST error:", error);
    return NextResponse.json(
      { error: "Failed to invite member" },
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

    const { memberId, role } = await req.json();

    if (!memberId || !role) {
      return NextResponse.json(
        { error: "Member ID and role are required" },
        { status: 400 }
      );
    }

    // memberId is encoded as `member-${email}`; recover the email
    const email = memberId.replace(/^member-/, "");

    // Find the member's current role
    const members = await buildTeamMembers(user.id);
    const member = members.find((m) => m.id === memberId);
    if (!member) {
      return NextResponse.json(
        { error: "Member not found" },
        { status: 404 }
      );
    }

    const oldRole = member.role;
    const event = await db.historyItem.create({
      data: {
        userId: user.id,
        action: "team",
        title: `Changed role of ${email} from ${oldRole} to ${role}`,
        meta: JSON.stringify({
          type: "role_change",
          email,
          from: oldRole,
          to: role,
          actor: user.name || user.email,
          timestamp: new Date().toISOString(),
        }),
      },
    });

    return NextResponse.json({
      success: true,
      eventId: event.id,
      member: { ...member, role: role as TeamMember["role"] },
    });
  } catch (error) {
    console.error("Team PATCH error:", error);
    return NextResponse.json(
      { error: "Failed to update member role" },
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

    const { memberId } = await req.json();

    if (!memberId) {
      return NextResponse.json(
        { error: "Member ID is required" },
        { status: 400 }
      );
    }

    const email = memberId.replace(/^member-/, "");

    const members = await buildTeamMembers(user.id);
    const member = members.find((m) => m.id === memberId);
    if (!member) {
      return NextResponse.json(
        { error: "Member not found" },
        { status: 404 }
      );
    }

    await db.historyItem.create({
      data: {
        userId: user.id,
        action: "team",
        title: `Removed ${email} from the team`,
        meta: JSON.stringify({
          type: "remove",
          email,
          actor: user.name || user.email,
          timestamp: new Date().toISOString(),
        }),
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Team DELETE error:", error);
    return NextResponse.json(
      { error: "Failed to remove member" },
      { status: 500 }
    );
  }
}
