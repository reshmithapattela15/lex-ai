"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Users,
  Mail,
  FileText,
  Activity,
  Shield,
  UserPlus,
  Loader2,
  Upload,
  Pencil,
  Trash2,
  Share2,
  Settings,
  Eye,
  Check,
  X,
  ChevronDown,
  Clock,
  MoreHorizontal,
  Crown,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { toast } from "sonner";

// Types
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

interface TeamStats {
  activeMembers: number;
  pendingInvites: number;
  documentsShared: number;
  activityThisWeek: number;
}

// Role badge color mapping
const roleBadgeClass: Record<string, string> = {
  Admin: "gradient-bg text-white border-0",
  Editor: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300 border-0",
  Viewer: "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300 border-0",
};

const roleDescription: Record<string, string> = {
  Admin: "Full access — manage team, settings, and all documents",
  Editor: "Can edit documents, chat with AI, and review contracts",
  Viewer: "Can only view documents — no editing or management",
};

// Status dot color
const statusDotClass: Record<string, string> = {
  Active: "bg-emerald-500",
  Invited: "bg-amber-500 badge-pulse",
  Inactive: "bg-stone-400 dark:bg-stone-500",
};

// Activity icon mapping
const activityIconMap: Record<string, typeof Upload> = {
  upload: Upload,
  review: Eye,
  role: Shield,
  share: Share2,
  edit: Pencil,
  invite: UserPlus,
  remove: Trash2,
  view: Eye,
};

// Permissions matrix
const permissions = [
  { action: "Upload Documents", Admin: true, Editor: true, Viewer: false },
  { action: "Review Contracts", Admin: true, Editor: true, Viewer: false },
  { action: "Edit Documents", Admin: true, Editor: true, Viewer: false },
  { action: "Delete Documents", Admin: true, Editor: false, Viewer: false },
  { action: "Share Documents", Admin: true, Editor: true, Viewer: false },
  { action: "Manage Team", Admin: true, Editor: false, Viewer: false },
];

function formatTime(date: string) {
  const diff = Date.now() - new Date(date).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export function TeamView() {
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [activity, setActivity] = useState<ActivityItem[]>([]);
  const [stats, setStats] = useState<TeamStats>({
    activeMembers: 0,
    pendingInvites: 0,
    documentsShared: 0,
    activityThisWeek: 0,
  });
  const [plan, setPlan] = useState("Free");
  const [loading, setLoading] = useState(true);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteForm, setInviteForm] = useState({
    email: "",
    role: "Editor" as "Admin" | "Editor" | "Viewer",
    message: "",
  });
  const [inviting, setInviting] = useState(false);

  useEffect(() => {
    loadTeamData();
  }, []);

  const loadTeamData = async () => {
    try {
      const res = await fetch("/api/team");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setMembers(data.members);
      setActivity(data.activity);
      setStats(data.stats);
      setPlan(data.plan);
    } catch {
      toast.error("Failed to load team data");
    } finally {
      setLoading(false);
    }
  };

  const handleInvite = async () => {
    if (!inviteForm.email.trim()) {
      toast.error("Please enter an email address");
      return;
    }
    setInviting(true);
    try {
      const res = await fetch("/api/team", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(inviteForm),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      toast.success("Invite sent!");
      setInviteOpen(false);
      setInviteForm({ email: "", role: "Editor", message: "" });
      loadTeamData();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to send invite"
      );
    } finally {
      setInviting(false);
    }
  };

  const handleChangeRole = async (memberId: string, newRole: string) => {
    try {
      const res = await fetch("/api/team", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ memberId, role: newRole }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      toast.success(`Role updated to ${newRole}`);
      loadTeamData();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to update role"
      );
    }
  };

  const handleRemoveMember = async (memberId: string) => {
    try {
      const res = await fetch("/api/team", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ memberId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      toast.success("Member removed");
      loadTeamData();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to remove member"
      );
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* A. Team Overview Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold tracking-tight gradient-text">
            Team Workspace
          </h1>
          <p className="text-muted-foreground mt-1 flex items-center gap-2">
            <Users className="h-4 w-4" />
            {members.length} team members
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Badge
            className={`text-xs font-semibold border-0 ${
              plan === "Enterprise"
                ? "gradient-bg text-white"
                : plan === "Pro"
                ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300"
                : "bg-stone-100 text-stone-700 dark:bg-stone-800 dark:text-stone-300"
            }`}
          >
            {plan === "Enterprise" && <Crown className="h-3 w-3 mr-1" />}
            {plan} Plan
          </Badge>
          <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
            <DialogTrigger asChild>
              <Button className="gradient-bg text-white">
                <UserPlus className="h-4 w-4 mr-2" />
                Invite Member
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <UserPlus className="h-5 w-5 text-primary" />
                  Invite Team Member
                </DialogTitle>
                <DialogDescription>
                  Send an invitation to join your team workspace
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-2">
                <div className="space-y-2">
                  <Label>Email Address</Label>
                  <Input
                    value={inviteForm.email}
                    onChange={(e) =>
                      setInviteForm({ ...inviteForm, email: e.target.value })
                    }
                    placeholder="colleague@example.com"
                    className="glass-input"
                    type="email"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Role</Label>
                  <Select
                    value={inviteForm.role}
                    onValueChange={(v) =>
                      setInviteForm({
                        ...inviteForm,
                        role: v as "Admin" | "Editor" | "Viewer",
                      })
                    }
                  >
                    <SelectTrigger className="glass-input">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Admin">
                        <div className="flex flex-col items-start">
                          <span className="font-medium">Admin</span>
                          <span className="text-xs text-muted-foreground">
                            {roleDescription.Admin}
                          </span>
                        </div>
                      </SelectItem>
                      <SelectItem value="Editor">
                        <div className="flex flex-col items-start">
                          <span className="font-medium">Editor</span>
                          <span className="text-xs text-muted-foreground">
                            {roleDescription.Editor}
                          </span>
                        </div>
                      </SelectItem>
                      <SelectItem value="Viewer">
                        <div className="flex flex-col items-start">
                          <span className="font-medium">Viewer</span>
                          <span className="text-xs text-muted-foreground">
                            {roleDescription.Viewer}
                          </span>
                        </div>
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>
                    Personal Message{" "}
                    <span className="text-muted-foreground font-normal">
                      (optional)
                    </span>
                  </Label>
                  <Textarea
                    value={inviteForm.message}
                    onChange={(e) =>
                      setInviteForm({ ...inviteForm, message: e.target.value })
                    }
                    placeholder="Add a personal note to the invitation..."
                    rows={3}
                    className="glass-input"
                  />
                </div>
              </div>
              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={() => setInviteOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleInvite}
                  disabled={inviting}
                  className="gradient-bg text-white"
                >
                  {inviting ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <Mail className="h-4 w-4 mr-2" />
                  )}
                  Send Invite
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* F. Quick Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: "Active Members",
            value: stats.activeMembers,
            icon: Users,
            color: "text-primary",
            bg: "bg-primary/10",
          },
          {
            label: "Pending Invites",
            value: stats.pendingInvites,
            icon: Mail,
            color: "text-amber-600 dark:text-amber-400",
            bg: "bg-amber-100 dark:bg-amber-900/30",
          },
          {
            label: "Documents Shared",
            value: stats.documentsShared,
            icon: FileText,
            color: "text-emerald-600 dark:text-emerald-400",
            bg: "bg-emerald-100 dark:bg-emerald-900/30",
          },
          {
            label: "Activity This Week",
            value: stats.activityThisWeek,
            icon: Activity,
            color: "text-primary",
            bg: "bg-primary/10",
          },
        ].map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: i * 0.1, duration: 0.3 }}
            className="animate-scale-in"
          >
            <Card className="card-hover">
              <CardContent className="p-4 lg:p-6">
                <div className="flex items-center gap-3">
                  <div
                    className={`h-10 w-10 rounded-xl ${stat.bg} flex items-center justify-center shrink-0`}
                  >
                    <stat.icon className={`h-5 w-5 ${stat.color}`} />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{stat.value}</p>
                    <p className="text-xs text-muted-foreground">
                      {stat.label}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* B. Team Members Table */}
      <Card className="glass-card">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Users className="h-5 w-5 text-primary" />
            Team Members
          </CardTitle>
          <CardDescription>
            Manage your team members and their access levels
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Member</TableHead>
                <TableHead className="hidden sm:table-cell">Email</TableHead>
                <TableHead>Role</TableHead>
                <TableHead className="hidden md:table-cell">Status</TableHead>
                <TableHead className="hidden lg:table-cell">
                  Last Active
                </TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <AnimatePresence>
                {members.length === 0 ? (
                  <motion.tr
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                  >
                    <TableCell colSpan={6} className="text-center py-12">
                      <Users className="h-10 w-10 text-muted-foreground/40 mx-auto mb-3" />
                      <p className="text-sm font-medium">No team members yet</p>
                      <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
                        Invite colleagues to collaborate on documents, share
                        insights, and manage contracts together.
                      </p>
                    </TableCell>
                  </motion.tr>
                ) : (
                  members.map((member, i) => (
                    <motion.tr
                      key={member.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.05, duration: 0.3 }}
                      className="group card-hover"
                    >
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Avatar className="h-8 w-8">
                            <AvatarFallback className="gradient-bg text-white text-xs font-semibold">
                              {member.avatar}
                            </AvatarFallback>
                          </Avatar>
                          <span className="font-medium text-sm">
                            {member.name}
                          </span>
                        </div>
                      </TableCell>
                    <TableCell className="hidden sm:table-cell">
                      <span className="text-sm text-muted-foreground">
                        {member.email}
                      </span>
                    </TableCell>
                    <TableCell>
                      <Badge
                        className={`text-xs font-medium ${roleBadgeClass[member.role]}`}
                      >
                        {member.role === "Admin" && (
                          <Crown className="h-3 w-3 mr-1" />
                        )}
                        {member.role}
                      </Badge>
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      <div className="flex items-center gap-2">
                        <div
                          className={`h-2 w-2 rounded-full ${statusDotClass[member.status]}`}
                        />
                        <span className="text-sm text-muted-foreground">
                          {member.status}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="hidden lg:table-cell">
                      <span className="text-sm text-muted-foreground flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {formatTime(member.lastActive)}
                      </span>
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                          >
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-48">
                          <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground">
                            Change Role
                          </div>
                          {(["Admin", "Editor", "Viewer"] as const).map(
                            (role) => (
                              <DropdownMenuItem
                                key={role}
                                onClick={() =>
                                  handleChangeRole(member.id, role)
                                }
                                disabled={member.role === role}
                                className="cursor-pointer"
                              >
                                <Badge
                                  className={`text-xs font-medium mr-2 ${roleBadgeClass[role]}`}
                                >
                                  {role}
                                </Badge>
                                {member.role === role && (
                                  <Check className="h-3 w-3 ml-auto text-primary" />
                                )}
                              </DropdownMenuItem>
                            )
                          )}
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            onClick={() => handleRemoveMember(member.id)}
                            className="cursor-pointer text-red-600 focus:text-red-600"
                          >
                            <Trash2 className="h-4 w-4 mr-2" />
                            Remove Member
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </motion.tr>
                  ))
                )}
              </AnimatePresence>
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* D. Role Permissions Matrix */}
      <Card className="glass-card">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Shield className="h-5 w-5 text-primary" />
            Role Permissions
          </CardTitle>
          <CardDescription>
            Understand what each role can do in your team workspace
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Accordion type="single" collapsible className="w-full">
            <AccordionItem value="permissions" className="border-0">
              <AccordionTrigger className="py-3 hover:no-underline">
                <span className="text-sm font-medium text-muted-foreground">
                  View Permission Matrix
                </span>
              </AccordionTrigger>
              <AccordionContent>
                <div className="rounded-lg border border-border/60 overflow-hidden">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-muted/30">
                        <TableHead className="font-semibold">Action</TableHead>
                        <TableHead className="text-center font-semibold">
                          Admin
                        </TableHead>
                        <TableHead className="text-center font-semibold">
                          Editor
                        </TableHead>
                        <TableHead className="text-center font-semibold">
                          Viewer
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {permissions.map((perm) => (
                        <TableRow key={perm.action}>
                          <TableCell className="font-medium text-sm">
                            {perm.action}
                          </TableCell>
                          {(["Admin", "Editor", "Viewer"] as const).map(
                            (role) => (
                              <TableCell
                                key={role}
                                className="text-center"
                              >
                                {perm[role] ? (
                                  <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400 mx-auto" />
                                ) : (
                                  <X className="h-4 w-4 text-red-400 dark:text-red-500 mx-auto" />
                                )}
                              </TableCell>
                            )
                          )}
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </CardContent>
      </Card>

      {/* E. Recent Team Activity */}
      <Card className="glass-card">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Activity className="h-5 w-5 text-primary" />
            Recent Team Activity
          </CardTitle>
          <CardDescription>
            Latest actions by your team members
          </CardDescription>
        </CardHeader>
        <CardContent>
          {activity.length === 0 ? (
            <div className="py-8 text-center">
              <Activity className="h-8 w-8 text-muted-foreground/30 mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">
                No recent activity
              </p>
            </div>
          ) : (
            <div className="max-h-64 overflow-y-auto scrollbar-thin space-y-3">
              <AnimatePresence>
                {activity.map((item, i) => {
                  const IconComp = activityIconMap[item.icon] || FileText;
                  return (
                    <motion.div
                      key={item.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.05, duration: 0.3 }}
                      className="flex items-start gap-3 p-3 rounded-xl border border-border/40 card-hover"
                    >
                      <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                        <IconComp className="h-4 w-4 text-primary" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm">
                          <span className="font-medium">{item.user}</span>{" "}
                          <span className="text-muted-foreground">
                            {item.action}
                          </span>{" "}
                          <span className="font-medium">{item.target}</span>
                        </p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {formatTime(item.timestamp)}
                        </p>
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
