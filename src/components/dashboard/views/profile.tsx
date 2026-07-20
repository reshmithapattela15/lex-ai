"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  User,
  Mail,
  Building2,
  Calendar,
  Shield,
  Loader2,
  Edit2,
  Save,
  Award,
  FileText,
  Activity,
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
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { toast } from "sonner";

export function ProfileView() {
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [form, setForm] = useState({ name: "", email: "", company: "" });
  const [stats, setStats] = useState({ documents: 0, chats: 0, risks: 0 });

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      const res = await fetch("/api/settings");
      const data = await res.json();
      setUser(data.user);
      setForm({
        name: data.user?.name || "",
        email: data.user?.email || "",
        company: data.user?.company || "",
      });

      // Load stats
      const insightsRes = await fetch("/api/insights");
      const insightsData = await insightsRes.json();
      if (insightsData.insights) {
        setStats({
          documents: insightsData.insights.totals.documents,
          chats: insightsData.insights.totals.chats,
          risks: insightsData.insights.totals.risks,
        });
      }
    } catch {
    } finally {
      setLoading(false);
    }
  };

  const save = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: form.name, company: form.company }),
      });
      if (!res.ok) throw new Error("Failed to save");
      toast.success("Profile updated!");
      setEditing(false);
      loadProfile();
    } catch {
      toast.error("Failed to update profile");
    } finally {
      setSaving(false);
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
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h1 className="text-2xl lg:text-3xl font-bold tracking-tight">Profile</h1>
        <p className="text-muted-foreground mt-1">
          Manage your personal information
        </p>
      </div>

      {/* Profile Header */}
      <Card className="overflow-hidden">
        <div className="h-32 gradient-bg" />
        <CardContent className="pt-0">
          <div className="flex flex-col sm:flex-row sm:items-end gap-4 -mt-12">
            <Avatar className="h-24 w-24 border-4 border-background">
              <AvatarFallback className="h-24 w-24 gradient-bg text-white text-2xl font-bold">
                {user?.name?.charAt(0) || user?.email?.charAt(0) || "U"}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 pb-2">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-xl font-bold">{user?.name || "User"}</h2>
                <Badge variant="secondary" className="capitalize gap-1">
                  <Shield className="h-3 w-3" />
                  {user?.role}
                </Badge>
                <Badge className="gradient-bg text-white capitalize">
                  <Award className="h-3 w-3 mr-1" />
                  {user?.plan} Plan
                </Badge>
              </div>
              <p className="text-sm text-muted-foreground mt-1">{user?.email}</p>
            </div>
            <Button
              variant={editing ? "default" : "outline"}
              onClick={() => (editing ? save() : setEditing(true))}
              disabled={saving}
              className={editing ? "gradient-bg text-white" : ""}
            >
              {saving ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : editing ? (
                <Save className="h-4 w-4 mr-2" />
              ) : (
                <Edit2 className="h-4 w-4 mr-2" />
              )}
              {editing ? "Save" : "Edit Profile"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: "Documents", value: stats.documents, icon: FileText, color: "from-amber-500 to-orange-500" },
          { label: "AI Chats", value: stats.chats, icon: Activity, color: "from-teal-500 to-emerald-500" },
          { label: "Risks Found", value: stats.risks, icon: Shield, color: "from-red-500 to-rose-500" },
        ].map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
          >
            <Card>
              <CardContent className="p-4">
                <div className={`flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br ${stat.color} text-white shadow-md mb-2`}>
                  <stat.icon className="h-4 w-4" />
                </div>
                <div className="text-2xl font-bold">{stat.value}</div>
                <p className="text-xs text-muted-foreground">{stat.label}</p>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Personal Info */}
      <Card>
        <CardHeader>
          <CardTitle>Personal Information</CardTitle>
          <CardDescription>Update your personal details</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Full Name</Label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  disabled={!editing}
                  className="pl-10"
                  placeholder="Your name"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Email</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  value={form.email}
                  disabled
                  className="pl-10 opacity-60"
                />
              </div>
            </div>
          </div>
          <div className="space-y-2">
            <Label>Company / Law Firm</Label>
            <div className="relative">
              <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                value={form.company}
                onChange={(e) => setForm({ ...form, company: e.target.value })}
                disabled={!editing}
                className="pl-10"
                placeholder="Your company"
              />
            </div>
          </div>
          {user?.createdAt && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground pt-2">
              <Calendar className="h-4 w-4" />
              Member since {new Date(user.createdAt).toLocaleDateString()}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
