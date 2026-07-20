import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";

// Mock data stored in memory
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

const initialMembers: TeamMember[] = [
  {
    id: "m1",
    name: "Sarah Mitchell",
    email: "sarah@lexai.com",
    role: "Admin",
    status: "Active",
    lastActive: new Date(Date.now() - 1000 * 60 * 5).toISOString(),
    avatar: "SM",
  },
  {
    id: "m2",
    name: "John Carter",
    email: "john@lexai.com",
    role: "Editor",
    status: "Active",
    lastActive: new Date(Date.now() - 1000 * 60 * 15).toISOString(),
    avatar: "JC",
  },
  {
    id: "m3",
    name: "Emily Rodriguez",
    email: "emily@lexai.com",
    role: "Editor",
    status: "Active",
    lastActive: new Date(Date.now() - 1000 * 60 * 45).toISOString(),
    avatar: "ER",
  },
  {
    id: "m4",
    name: "Mike Chen",
    email: "mike@lexai.com",
    role: "Viewer",
    status: "Active",
    lastActive: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
    avatar: "MC",
  },
  {
    id: "m5",
    name: "Alex Thompson",
    email: "alex@lawfirm.com",
    role: "Viewer",
    status: "Invited",
    lastActive: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
    avatar: "AT",
  },
  {
    id: "m6",
    name: "Diana Patel",
    email: "diana@lexai.com",
    role: "Editor",
    status: "Inactive",
    lastActive: new Date(Date.now() - 1000 * 60 * 60 * 24 * 7).toISOString(),
    avatar: "DP",
  },
];

const initialActivity: ActivityItem[] = [
  {
    id: "a1",
    user: "John Carter",
    action: "uploaded",
    target: "NDA_Agreement.pdf",
    timestamp: new Date(Date.now() - 1000 * 60 * 10).toISOString(),
    icon: "upload",
  },
  {
    id: "a2",
    user: "Emily Rodriguez",
    action: "reviewed",
    target: "Contract_v2.docx",
    timestamp: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
    icon: "review",
  },
  {
    id: "a3",
    user: "Mike Chen",
    action: "changed role of",
    target: "alex@lawfirm.com to Viewer",
    timestamp: new Date(Date.now() - 1000 * 60 * 60).toISOString(),
    icon: "role",
  },
  {
    id: "a4",
    user: "Sarah Mitchell",
    action: "shared",
    target: "Partnership_Agreement.pdf with team",
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 3).toISOString(),
    icon: "share",
  },
  {
    id: "a5",
    user: "John Carter",
    action: "edited",
    target: "Employment_Contract.docx",
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(),
    icon: "edit",
  },
  {
    id: "a6",
    user: "Emily Rodriguez",
    action: "uploaded",
    target: "Lease_Agreement_2024.pdf",
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 8).toISOString(),
    icon: "upload",
  },
  {
    id: "a7",
    user: "Sarah Mitchell",
    action: "invited",
    target: "alex@lawfirm.com to the team",
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
    icon: "invite",
  },
  {
    id: "a8",
    user: "Mike Chen",
    action: "viewed",
    target: "IP_Assignment.pdf",
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 24 * 2).toISOString(),
    icon: "view",
  },
];

// In-memory store so mutations persist during the session
let members = [...initialMembers];
let activity = [...initialActivity];

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const activeMembers = members.filter((m) => m.status === "Active").length;
    const pendingInvites = members.filter((m) => m.status === "Invited").length;
    const documentsShared = 24;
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
      plan: user.plan || "Free",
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
    if (members.some((m) => m.email === email)) {
      return NextResponse.json(
        { error: "This email is already on the team" },
        { status: 400 }
      );
    }

    const newMember: TeamMember = {
      id: `m${Date.now()}`,
      name: email.split("@")[0],
      email,
      role: role as "Admin" | "Editor" | "Viewer",
      status: "Invited",
      lastActive: new Date().toISOString(),
      avatar: email.slice(0, 2).toUpperCase(),
    };

    members.push(newMember);

    // Add activity
    activity.unshift({
      id: `a${Date.now()}`,
      user: user.name || user.email,
      action: "invited",
      target: `${email} to the team as ${role}`,
      timestamp: new Date().toISOString(),
      icon: "invite",
    });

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

    const memberIndex = members.findIndex((m) => m.id === memberId);
    if (memberIndex === -1) {
      return NextResponse.json(
        { error: "Member not found" },
        { status: 404 }
      );
    }

    const oldRole = members[memberIndex].role;
    members[memberIndex] = {
      ...members[memberIndex],
      role: role as "Admin" | "Editor" | "Viewer",
    };

    // Add activity
    activity.unshift({
      id: `a${Date.now()}`,
      user: user.name || user.email,
      action: "changed role of",
      target: `${members[memberIndex].email} from ${oldRole} to ${role}`,
      timestamp: new Date().toISOString(),
      icon: "role",
    });

    return NextResponse.json({ success: true, member: members[memberIndex] });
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

    const member = members.find((m) => m.id === memberId);
    if (!member) {
      return NextResponse.json(
        { error: "Member not found" },
        { status: 404 }
      );
    }

    members = members.filter((m) => m.id !== memberId);

    // Add activity
    activity.unshift({
      id: `a${Date.now()}`,
      user: user.name || user.email,
      action: "removed",
      target: `${member.email} from the team`,
      timestamp: new Date().toISOString(),
      icon: "remove",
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
