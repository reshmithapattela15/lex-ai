"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Share2,
  FileText,
  Link2,
  Users,
  ExternalLink,
  Copy,
  Eye,
  Pencil,
  Shield,
  Trash2,
  Loader2,
  Clock,
  Check,
  X,
  Download,
  Link2Off,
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
import { Switch } from "@/components/ui/switch";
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
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";

// Types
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

interface ShareStats {
  sharedDocsCount: number;
  activeLinksCount: number;
  teamAccessCount: number;
  externalSharesCount: number;
}

// Permission badge helper
function PermissionBadge({ permission }: { permission: string }) {
  const config: Record<string, { label: string; className: string; icon: typeof Shield }> = {
    full_access: {
      label: "Full Access",
      className: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20",
      icon: Shield,
    },
    can_edit: {
      label: "Can Edit",
      className: "bg-amber-500/10 text-amber-600 border-amber-500/20",
      icon: Pencil,
    },
    can_view: {
      label: "Can View",
      className: "bg-primary/10 text-primary border-primary/20",
      icon: Eye,
    },
  };

  const c = config[permission] || config.can_view;
  const Icon = c.icon;

  return (
    <Badge variant="outline" className={`text-xs gap-1 ${c.className}`}>
      <Icon className="h-3 w-3" />
      {c.label}
    </Badge>
  );
}

// Activity icon helper
function ActivityIcon({ icon }: { icon: string }) {
  const iconMap: Record<string, { icon: typeof Share2; className: string }> = {
    share: { icon: Share2, className: "text-emerald-500" },
    eye: { icon: Eye, className: "text-primary" },
    link: { icon: Link2, className: "text-amber-500" },
    "link-off": { icon: Link2Off, className: "text-red-500" },
    shield: { icon: Shield, className: "text-emerald-500" },
    "x-circle": { icon: X, className: "text-red-500" },
    download: { icon: Download, className: "text-primary" },
  };

  const config = iconMap[icon] || iconMap.share;
  const Icon = config.icon;

  return (
    <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted ${config.className}`}>
      <Icon className="h-4 w-4" />
    </div>
  );
}

// Format relative time
function formatRelativeTime(dateStr: string) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString();
}

export function SharesView() {
  const [documents, setDocuments] = useState<SharedDocument[]>([]);
  const [activities, setActivities] = useState<ShareActivity[]>([]);
  const [stats, setStats] = useState<ShareStats>({
    sharedDocsCount: 0,
    activeLinksCount: 0,
    teamAccessCount: 0,
    externalSharesCount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [shareDialogOpen, setShareDialogOpen] = useState(false);
  const [sharing, setSharing] = useState(false);

  // Share dialog form state
  const [selectedDoc, setSelectedDoc] = useState("");
  const [shareEmail, setShareEmail] = useState("");
  const [sharePermission, setSharePermission] = useState("can_view");
  const [shareMessage, setShareMessage] = useState("");
  const [sharePublicLink, setSharePublicLink] = useState(false);
  const [shareExpiry, setShareExpiry] = useState("");

  // Mock user documents for the selector
  const userDocuments = [
    { id: "d1", title: "NDA_Agreement.pdf", type: "PDF" },
    { id: "d2", title: "Employment_Contract.docx", type: "DOCX" },
    { id: "d3", title: "Service_Agreement.pdf", type: "PDF" },
    { id: "d4", title: "Partnership_Deed.pdf", type: "PDF" },
    { id: "d5", title: "Lease_Agreement_2024.pdf", type: "PDF" },
    { id: "d6", title: "IP_Assignment.pdf", type: "PDF" },
  ];

  // Auto-suggest emails
  const suggestEmails = [
    "sarah@lexai.com",
    "john@lawfirm.com",
    "emily@lexai.com",
    "mike@lexai.com",
    "alex@external.com",
  ];

  const [emailSuggestions, setEmailSuggestions] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/shares");
      if (res.ok) {
        const data = await res.json();
        setDocuments(data.documents || []);
        setActivities(data.activities || []);
        setStats(data.stats || stats);
      }
    } catch {
      toast.error("Failed to load shares data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleShare = async () => {
    if (!selectedDoc) {
      toast.error("Please select a document to share");
      return;
    }

    setSharing(true);
    try {
      const doc = userDocuments.find((d) => d.id === selectedDoc);
      const res = await fetch("/api/shares", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          documentTitle: doc?.title || selectedDoc,
          fileType: doc?.type || "PDF",
          shareWithEmail: shareEmail,
          permission: sharePermission,
          message: shareMessage,
          publicLink: sharePublicLink,
          linkExpiry: shareExpiry || null,
        }),
      });

      if (res.ok) {
        toast.success("Document shared successfully!");
        setShareDialogOpen(false);
        resetShareForm();
        fetchData();
      } else {
        const data = await res.json();
        toast.error(data.error || "Failed to share document");
      }
    } catch {
      toast.error("Failed to share document");
    } finally {
      setSharing(false);
    }
  };

  const resetShareForm = () => {
    setSelectedDoc("");
    setShareEmail("");
    setSharePermission("can_view");
    setShareMessage("");
    setSharePublicLink(false);
    setShareExpiry("");
  };

  const handleTogglePublicLink = async (docId: string, currentValue: boolean) => {
    try {
      const res = await fetch("/api/shares", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ documentId: docId, publicLink: !currentValue }),
      });

      if (res.ok) {
        setDocuments((prev) =>
          prev.map((d) =>
            d.id === docId ? { ...d, publicLink: !currentValue } : d
          )
        );
        toast.success(currentValue ? "Public link disabled" : "Public link enabled");
      }
    } catch {
      toast.error("Failed to update link settings");
    }
  };

  const handleCopyLink = (docTitle: string) => {
    const link = `https://lexai.app/share/${docTitle.toLowerCase().replace(/\s+/g, "-")}`;
    navigator.clipboard.writeText(link).then(() => {
      toast.success("Link copied to clipboard!");
    }).catch(() => {
      toast.error("Failed to copy link");
    });
  };

  const handleRevokeAccess = async (docId: string, userId?: string) => {
    try {
      const res = await fetch("/api/shares", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ documentId: docId, userId }),
      });

      if (res.ok) {
        if (userId) {
          setDocuments((prev) =>
            prev.map((d) =>
              d.id === docId
                ? { ...d, sharedWith: d.sharedWith.filter((s) => s.id !== userId) }
                : d
            )
          );
          toast.success("Access revoked");
        } else {
          setDocuments((prev) => prev.filter((d) => d.id !== docId));
          toast.success("All access revoked");
        }
        fetchData();
      }
    } catch {
      toast.error("Failed to revoke access");
    }
  };

  const handleEmailInput = (value: string) => {
    setShareEmail(value);
    if (value.length > 0) {
      const filtered = suggestEmails.filter((e) =>
        e.toLowerCase().includes(value.toLowerCase())
      );
      setEmailSuggestions(filtered);
      setShowSuggestions(filtered.length > 0);
    } else {
      setShowSuggestions(false);
    }
  };

  // Stats cards data
  const statsCards = [
    {
      title: "Shared Documents",
      value: stats.sharedDocsCount,
      icon: FileText,
      color: "text-primary",
      bgColor: "bg-primary/10",
    },
    {
      title: "Active Links",
      value: stats.activeLinksCount,
      icon: Link2,
      color: "text-amber-600",
      bgColor: "bg-amber-500/10",
    },
    {
      title: "Team Access",
      value: stats.teamAccessCount,
      icon: Users,
      color: "text-emerald-600",
      bgColor: "bg-emerald-500/10",
    },
    {
      title: "External Shares",
      value: stats.externalSharesCount,
      icon: ExternalLink,
      color: "text-rose-600",
      bgColor: "bg-rose-500/10",
    },
  ];

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <div className="h-8 w-64 skeleton-loading rounded-lg" />
            <div className="h-4 w-96 skeleton-loading rounded-lg mt-2" />
          </div>
          <div className="h-10 w-36 skeleton-loading rounded-lg" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 skeleton-loading rounded-xl" />
          ))}
        </div>
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-32 skeleton-loading rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* A. Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            <span className="gradient-text">Document Sharing</span>
          </h1>
          <p className="text-muted-foreground mt-1">
            Share documents securely with team members and external collaborators
          </p>
        </div>

        <Dialog open={shareDialogOpen} onOpenChange={setShareDialogOpen}>
          <DialogTrigger asChild>
            <Button className="gradient-bg text-white shadow-lg shadow-primary/20 gap-2">
              <Share2 className="h-4 w-4" />
              Share Document
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle className="gradient-text">Share Document</DialogTitle>
              <DialogDescription>
                Share a document with team members or generate a public link.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-2">
              {/* Document Selector */}
              <div className="space-y-2">
                <Label>Select Document</Label>
                <Select value={selectedDoc} onValueChange={setSelectedDoc}>
                  <SelectTrigger className="glass-input">
                    <SelectValue placeholder="Choose a document..." />
                  </SelectTrigger>
                  <SelectContent>
                    {userDocuments.map((doc) => (
                      <SelectItem key={doc.id} value={doc.id}>
                        <div className="flex items-center gap-2">
                          <FileText className="h-4 w-4 text-primary" />
                          {doc.title}
                          <Badge variant="secondary" className="text-xs ml-1">
                            {doc.type}
                          </Badge>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Share with email */}
              <div className="space-y-2 relative">
                <Label>Share with (email)</Label>
                <Input
                  placeholder="Enter email address..."
                  value={shareEmail}
                  onChange={(e) => handleEmailInput(e.target.value)}
                  className="glass-input"
                  onFocus={() => {
                    if (emailSuggestions.length > 0) setShowSuggestions(true);
                  }}
                  onBlur={() => {
                    setTimeout(() => setShowSuggestions(false), 200);
                  }}
                />
                {showSuggestions && (
                  <div className="absolute top-full left-0 right-0 z-10 mt-1 rounded-lg border border-border bg-popover shadow-lg overflow-hidden">
                    {emailSuggestions.map((email) => (
                      <button
                        key={email}
                        className="w-full px-3 py-2 text-sm text-left hover:bg-accent transition-colors flex items-center gap-2"
                        onMouseDown={() => {
                          setShareEmail(email);
                          setShowSuggestions(false);
                        }}
                      >
                        <div className="h-6 w-6 rounded-full gradient-bg flex items-center justify-center text-white text-xs">
                          {email.slice(0, 2).toUpperCase()}
                        </div>
                        {email}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Permission Selector */}
              <div className="space-y-2">
                <Label>Permission Level</Label>
                <Select value={sharePermission} onValueChange={setSharePermission}>
                  <SelectTrigger className="glass-input">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="full_access">
                      <div className="flex items-center gap-2">
                        <Shield className="h-4 w-4 text-emerald-500" />
                        Full Access
                      </div>
                    </SelectItem>
                    <SelectItem value="can_edit">
                      <div className="flex items-center gap-2">
                        <Pencil className="h-4 w-4 text-amber-500" />
                        Can Edit
                      </div>
                    </SelectItem>
                    <SelectItem value="can_view">
                      <div className="flex items-center gap-2">
                        <Eye className="h-4 w-4 text-primary" />
                        Can View
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Personal message */}
              <div className="space-y-2">
                <Label>Personal Message (optional)</Label>
                <Textarea
                  placeholder="Add a message for the recipient..."
                  value={shareMessage}
                  onChange={(e) => setShareMessage(e.target.value)}
                  className="glass-input min-h-[80px] resize-none"
                />
              </div>

              {/* Public link toggle */}
              <div className="flex items-center justify-between rounded-lg border border-border p-3">
                <div className="space-y-0.5">
                  <Label className="text-sm font-medium">Generate Public Link</Label>
                  <p className="text-xs text-muted-foreground">
                    Anyone with the link can access
                  </p>
                </div>
                <Switch
                  checked={sharePublicLink}
                  onCheckedChange={setSharePublicLink}
                />
              </div>

              {/* Expiry date */}
              {sharePublicLink && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="space-y-2"
                >
                  <Label>Link Expiry (optional)</Label>
                  <Input
                    type="date"
                    value={shareExpiry}
                    onChange={(e) => setShareExpiry(e.target.value)}
                    className="glass-input"
                    min={new Date().toISOString().split("T")[0]}
                  />
                </motion.div>
              )}
            </div>

            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setShareDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button
                onClick={handleShare}
                disabled={sharing || !selectedDoc}
                className="gradient-bg text-white gap-2"
              >
                {sharing ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Share2 className="h-4 w-4" />
                )}
                Share
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* B. Quick Stats Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statsCards.map((stat, index) => (
          <motion.div
            key={stat.title}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: index * 0.1, duration: 0.3 }}
          >
            <Card className="card-hover glass-card">
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-xl ${stat.bgColor}`}
                  >
                    <stat.icon className={`h-5 w-5 ${stat.color}`} />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{stat.value}</p>
                    <p className="text-xs text-muted-foreground">{stat.title}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* C. Shared Documents List */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Shared Documents</h2>
          <Badge variant="secondary" className="text-xs">
            {documents.length} documents
          </Badge>
        </div>

        {documents.length === 0 ? (
          <Card className="glass-card">
            <CardContent className="p-12">
              <div className="flex flex-col items-center justify-center text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 mb-4">
                  <Share2 className="h-8 w-8 text-primary" />
                </div>
                <h3 className="text-lg font-semibold">No Shared Documents</h3>
                <p className="text-sm text-muted-foreground mt-1 max-w-md">
                  Start sharing documents with your team or create public links for external access.
                </p>
                <Button
                  className="mt-4 gradient-bg text-white gap-2"
                  onClick={() => setShareDialogOpen(true)}
                >
                  <Share2 className="h-4 w-4" />
                  Share Your First Document
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {documents.map((doc, index) => (
              <motion.div
                key={doc.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.05, duration: 0.3 }}
              >
                <Card className="card-hover glass-card overflow-hidden">
                  <CardContent className="p-4">
                    <div className="flex flex-col lg:flex-row lg:items-center gap-4">
                      {/* Document info */}
                      <div className="flex items-center gap-3 flex-1 min-w-0">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 shrink-0">
                          <FileText className="h-5 w-5 text-primary" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="font-medium truncate">{doc.title}</p>
                            <Badge variant="secondary" className="text-xs shrink-0">
                              {doc.fileType}
                            </Badge>
                          </div>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            Shared {formatRelativeTime(doc.createdAt)}
                          </p>
                        </div>
                      </div>

                      {/* Shared with avatars */}
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-muted-foreground shrink-0 hidden sm:block">
                          Shared with:
                        </span>
                        <div className="flex -space-x-2">
                          {doc.sharedWith.slice(0, 3).map((user) => (
                            <Avatar
                              key={user.id}
                              className="h-7 w-7 border-2 border-background"
                            >
                              <AvatarFallback className="gradient-bg text-white text-xs">
                                {user.avatar}
                              </AvatarFallback>
                            </Avatar>
                          ))}
                          {doc.sharedWith.length > 3 && (
                            <div className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-background bg-muted text-xs font-medium">
                              +{doc.sharedWith.length - 3}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Permission badges */}
                      <div className="flex flex-wrap gap-1.5">
                        {doc.sharedWith.slice(0, 2).map((user) => (
                          <PermissionBadge key={user.id} permission={user.permission} />
                        ))}
                        {doc.sharedWith.length > 2 && (
                          <Badge variant="outline" className="text-xs">
                            +{doc.sharedWith.length - 2} more
                          </Badge>
                        )}
                      </div>

                      {/* Actions */}
                      <div className="flex items-center gap-2 shrink-0">
                        {/* Public link toggle */}
                        <div className="flex items-center gap-1.5">
                          <Label className="text-xs text-muted-foreground hidden sm:block">
                            {doc.publicLink ? "Public" : "Private"}
                          </Label>
                          <Switch
                            checked={doc.publicLink}
                            onCheckedChange={() =>
                              handleTogglePublicLink(doc.id, doc.publicLink)
                            }
                            className="scale-75"
                          />
                        </div>

                        {/* Copy link */}
                        {doc.publicLink && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => handleCopyLink(doc.title)}
                          >
                            <Copy className="h-4 w-4" />
                          </Button>
                        )}

                        {/* Revoke access */}
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-red-500 hover:text-red-600 hover:bg-red-500/10"
                          onClick={() => handleRevokeAccess(doc.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>

                    {/* Expanded user list on mobile */}
                    <div className="mt-3 pt-3 border-t border-border/40 lg:hidden">
                      <p className="text-xs font-medium text-muted-foreground mb-2">
                        People with access:
                      </p>
                      <div className="space-y-1.5">
                        {doc.sharedWith.map((user) => (
                          <div
                            key={user.id}
                            className="flex items-center justify-between"
                          >
                            <div className="flex items-center gap-2">
                              <Avatar className="h-6 w-6">
                                <AvatarFallback className="gradient-bg text-white text-[10px]">
                                  {user.avatar}
                                </AvatarFallback>
                              </Avatar>
                              <span className="text-xs truncate">
                                {user.email}
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <PermissionBadge permission={user.permission} />
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-6 w-6 text-red-500 hover:text-red-600"
                                onClick={() =>
                                  handleRevokeAccess(doc.id, user.id)
                                }
                              >
                                <X className="h-3 w-3" />
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Desktop expanded user list */}
                    <div className="hidden lg:block mt-3 pt-3 border-t border-border/40">
                      <div className="flex flex-wrap gap-2">
                        {doc.sharedWith.map((user) => (
                          <div
                            key={user.id}
                            className="flex items-center gap-2 rounded-lg border border-border/50 px-2 py-1"
                          >
                            <Avatar className="h-5 w-5">
                              <AvatarFallback className="gradient-bg text-white text-[9px]">
                                {user.avatar}
                              </AvatarFallback>
                            </Avatar>
                            <span className="text-xs truncate max-w-[140px]">
                              {user.email}
                            </span>
                            <PermissionBadge permission={user.permission} />
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-5 w-5 text-red-500 hover:text-red-600"
                              onClick={() =>
                                handleRevokeAccess(doc.id, user.id)
                              }
                            >
                              <X className="h-3 w-3" />
                            </Button>
                          </div>
                        ))}
                      </div>
                      {doc.publicLink && doc.linkExpiry && (
                        <div className="flex items-center gap-1.5 mt-2 text-xs text-muted-foreground">
                          <Clock className="h-3 w-3" />
                          Link expires: {new Date(doc.linkExpiry).toLocaleDateString()}
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* E. Recent Sharing Activity */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Recent Sharing Activity</h2>
          <Badge variant="secondary" className="text-xs">
            {activities.length} events
          </Badge>
        </div>

        <Card className="glass-card">
          <CardContent className="p-4">
            {activities.length === 0 ? (
              <div className="py-8 text-center">
                <Clock className="h-8 w-8 text-muted-foreground/40 mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">No recent activity</p>
              </div>
            ) : (
              <div className="relative">
                {/* Timeline line */}
                <div className="absolute left-4 top-0 bottom-0 w-px bg-border" />

                <div className="space-y-4 max-h-96 overflow-y-auto scrollbar-thin">
                  {activities.map((activity, index) => (
                    <motion.div
                      key={activity.id}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.05, duration: 0.2 }}
                      className="relative flex items-start gap-4 pl-8"
                    >
                      {/* Timeline dot & icon */}
                      <div className="absolute left-0 top-0">
                        <ActivityIcon icon={activity.icon} />
                      </div>

                      {/* Activity content */}
                      <div className="flex-1 min-w-0 pb-1">
                        <p className="text-sm">
                          <span className="font-medium">{activity.actor}</span>{" "}
                          {getActivityText(activity)}
                          {activity.target && (
                            <span className="font-medium text-primary">
                              {" "}{activity.target}
                            </span>
                          )}
                        </p>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="text-xs text-muted-foreground">
                            {formatRelativeTime(activity.timestamp)}
                          </span>
                          <Badge
                            variant="outline"
                            className="text-[10px] px-1.5 py-0"
                          >
                            {activity.documentTitle}
                          </Badge>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

// Helper to generate activity text
function getActivityText(activity: ShareActivity): string {
  switch (activity.action) {
    case "shared":
      return "shared document with ";
    case "viewed":
      return "viewed document ";
    case "public_link_created":
      return "created a public link for ";
    case "public_link_disabled":
      return "disabled public link for ";
    case "permission_changed":
      return "changed permissions for ";
    case "access_revoked":
      return "revoked access for ";
    case "downloaded":
      return "downloaded document ";
    default:
      return `${activity.action} `;
  }
}
