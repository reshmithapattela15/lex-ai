"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  Settings as SettingsIcon,
  Moon,
  Sun,
  Globe,
  Bell,
  Key,
  Trash2,
  Loader2,
  Save,
  User,
  ShieldAlert,
  Lock,
  Zap,
  Palette,
  Languages,
  Database,
} from "lucide-react";
import { useTheme } from "next-themes";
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
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useAppStore } from "@/lib/store";
import { toast } from "sonner";

const proFeatures = [
  { name: "Unlimited Document Analysis", icon: Database },
  { name: "Priority AI Processing", icon: Zap },
  { name: "Advanced Risk Models", icon: ShieldAlert },
  { name: "Team Collaboration", icon: User },
  { name: "Custom Clause Templates", icon: Languages },
  { name: "API Access", icon: Key },
];

export function SettingsView() {
  const { theme, setTheme } = useTheme();
  const { setView } = useAppStore();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [settings, setSettings] = useState({
    theme: "light",
    language: "en",
    notificationsEnabled: true,
    emailAlerts: true,
    expiryAlerts: true,
    apiKeys: "",
  });
  const [userInfo, setUserInfo] = useState<any>(null);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const res = await fetch("/api/settings");
      const data = await res.json();
      setSettings({
        theme: data.settings?.theme || "light",
        language: data.settings?.language || "en",
        notificationsEnabled: data.settings?.notificationsEnabled ?? true,
        emailAlerts: data.settings?.emailAlerts ?? true,
        expiryAlerts: data.settings?.expiryAlerts ?? true,
        apiKeys: data.settings?.apiKeys || "",
      });
      setUserInfo(data.user);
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
        body: JSON.stringify(settings),
      });
      if (!res.ok) throw new Error("Failed to save");
      toast.success("Settings saved!");
    } catch {
      toast.error("Failed to save settings");
    } finally {
      setSaving(false);
    }
  };

  const deleteAccount = async () => {
    toast.info("Account deletion would be processed securely in production.");
    setView("landing");
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <div>
        <h1 className="text-2xl lg:text-3xl font-bold tracking-tight gradient-text">Settings</h1>
        <p className="text-muted-foreground mt-1">
          Manage your preferences and account settings
        </p>
      </div>

      {/* Appearance */}
      <Card className="card-hover">
        <CardHeader>
          <CardTitle className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg gradient-warm text-white shrink-0">
              <Palette className="h-4 w-4" />
            </div>
            Appearance
          </CardTitle>
          <CardDescription>Customize how LexAI looks</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-secondary">
                {theme === "dark" ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
              </div>
              <div>
                <Label>Theme</Label>
                <p className="text-xs text-muted-foreground">Light or dark mode</p>
              </div>
            </div>
            <div className="flex gap-2">
              <Button
                variant={theme === "light" ? "default" : "outline"}
                size="sm"
                onClick={() => { setTheme("light"); setSettings({ ...settings, theme: "light" }); }}
                className={theme === "light" ? "gradient-bg text-white shadow-sm" : ""}
              >
                <Sun className="h-3.5 w-3.5 mr-1" />
                Light
              </Button>
              <Button
                variant={theme === "dark" ? "default" : "outline"}
                size="sm"
                onClick={() => { setTheme("dark"); setSettings({ ...settings, theme: "dark" }); }}
                className={theme === "dark" ? "gradient-bg text-white shadow-sm" : ""}
              >
                <Moon className="h-3.5 w-3.5 mr-1" />
                Dark
              </Button>
            </div>
          </div>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-secondary">
                <Globe className="h-4 w-4" />
              </div>
              <div>
                <Label>Language</Label>
                <p className="text-xs text-muted-foreground">Interface language</p>
              </div>
            </div>
            <Select value={settings.language} onValueChange={(v) => setSettings({ ...settings, language: v })}>
              <SelectTrigger className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="en">English</SelectItem>
                <SelectItem value="hi">Hindi</SelectItem>
                <SelectItem value="te">Telugu</SelectItem>
                <SelectItem value="fr">French</SelectItem>
                <SelectItem value="de">German</SelectItem>
                <SelectItem value="es">Spanish</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Notifications */}
      <Card className="card-hover">
        <CardHeader>
          <CardTitle className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg gradient-cool text-white shrink-0">
              <Bell className="h-4 w-4" />
            </div>
            Notifications
          </CardTitle>
          <CardDescription>Manage your notification preferences</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {[
            { key: "notificationsEnabled", label: "Push Notifications", desc: "Receive in-app notifications" },
            { key: "emailAlerts", label: "Email Alerts", desc: "Get notified via email" },
            { key: "expiryAlerts", label: "Contract Expiry Alerts", desc: "Remind about expiring contracts" },
          ].map((item) => (
            <div key={item.key} className="flex items-center justify-between">
              <div>
                <Label>{item.label}</Label>
                <p className="text-xs text-muted-foreground">{item.desc}</p>
              </div>
              <Switch
                checked={(settings as any)[item.key]}
                onCheckedChange={(v) => setSettings({ ...settings, [item.key]: v })}
                className="data-[state=checked]:bg-primary"
              />
            </div>
          ))}
        </CardContent>
      </Card>

      {/* API Keys */}
      <Card className="card-hover">
        <CardHeader>
          <CardTitle className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg gradient-sunset text-white shrink-0">
              <Key className="h-4 w-4" />
            </div>
            API Keys
          </CardTitle>
          <CardDescription>Manage your integration API keys</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>OpenAI API Key</Label>
            <Input
              type="password"
              value={settings.apiKeys}
              onChange={(e) => setSettings({ ...settings, apiKeys: e.target.value })}
              placeholder="sk-..."
              className="glass-input"
            />
            <p className="text-xs text-muted-foreground">
              Your API keys are encrypted and stored securely
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Pro Features */}
      <Card className="card-hover gradient-border">
        <CardHeader>
          <CardTitle className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg gradient-bg text-white shrink-0">
              <Zap className="h-4 w-4" />
            </div>
            Pro Features
          </CardTitle>
          <CardDescription>Upgrade to unlock all features</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid sm:grid-cols-2 gap-3">
            {proFeatures.map((feature, i) => (
              <motion.div
                key={feature.name}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                className="flex items-center gap-3 p-3 rounded-lg bg-muted/50 opacity-60"
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-secondary shrink-0">
                  <feature.icon className="h-4 w-4 text-muted-foreground" />
                </div>
                <span className="text-sm">{feature.name}</span>
                <Lock className="h-3.5 w-3.5 text-muted-foreground ml-auto shrink-0" />
              </motion.div>
            ))}
          </div>
          <Button className="w-full mt-4 gradient-bg text-white" onClick={() => toast.info("Upgrade flow would open here.")}>
            <Zap className="h-4 w-4 mr-2" />
            Upgrade to Pro
          </Button>
        </CardContent>
      </Card>

      {/* Account */}
      <Card className="card-hover">
        <CardHeader>
          <CardTitle className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-secondary shrink-0">
              <User className="h-4 w-4 text-primary" />
            </div>
            Account
          </CardTitle>
          <CardDescription>Manage your account</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {userInfo && (
            <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
              <div className="flex h-10 w-10 items-center justify-center rounded-full gradient-bg text-white font-semibold">
                {userInfo.name?.charAt(0) || userInfo.email?.charAt(0)}
              </div>
              <div>
                <p className="text-sm font-medium">{userInfo.name || "User"}</p>
                <p className="text-xs text-muted-foreground">{userInfo.email}</p>
              </div>
              <Badge variant="secondary" className="ml-auto capitalize">
                {userInfo.plan}
              </Badge>
            </div>
          )}
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="outline" className="w-full text-red-600 hover:text-red-700 border-red-500/30">
                <Trash2 className="h-4 w-4 mr-2" />
                Delete Account
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle className="flex items-center gap-2">
                  <ShieldAlert className="h-5 w-5 text-red-500" />
                  Delete Account?
                </AlertDialogTitle>
                <AlertDialogDescription>
                  This will permanently delete your account and all associated data including documents, chats, and history. This action cannot be undone.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  onClick={deleteAccount}
                  className="bg-red-600 hover:bg-red-700"
                >
                  Delete Account
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </CardContent>
      </Card>

      {/* Save Button with gradient */}
      <div className="flex justify-end gap-3">
        <Button variant="outline" onClick={loadSettings} className="card-hover">
          Reset
        </Button>
        <Button onClick={save} disabled={saving} className="gradient-bg text-white shadow-lg shadow-primary/20 min-w-[140px]">
          {saving ? (
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
          ) : (
            <Save className="h-4 w-4 mr-2" />
          )}
          Save Changes
        </Button>
      </div>
    </div>
  );
}
