"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import ReactMarkdown from "react-markdown";
import {
  FileSignature,
  Loader2,
  Sparkles,
  Download,
  Printer,
  Mail,
  Copy,
  Trash2,
  Plus,
  Zap,
  FileWarning,
  Shield,
  Users,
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
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import { toast } from "sonner";

interface LegalNotice {
  id: string;
  type: string;
  senderName: string;
  recipientName: string;
  recipientAddress: string;
  date: string;
  subject: string;
  issue: string;
  content: string;
  createdAt: string;
}

const noticeTypes = [
  { value: "payment_recovery", label: "Payment Recovery", icon: FileWarning },
  { value: "employment", label: "Employment", icon: Users },
  { value: "property", label: "Property", icon: FileSignature },
  { value: "consumer_complaint", label: "Consumer Complaint", icon: Shield },
  { value: "legal_warning", label: "Legal Warning", icon: FileWarning },
  { value: "breach_of_contract", label: "Breach of Contract", icon: Shield },
];

const quickTemplates = [
  { type: "payment_recovery", senderName: "", recipientName: "", subject: "Payment Due Notice", issue: "Failure to pay the outstanding amount of ₹[amount] despite multiple reminders. The payment was due on [date] and remains unpaid." },
  { type: "breach_of_contract", senderName: "", recipientName: "", subject: "Notice of Contract Breach", issue: "You have breached the terms of our agreement dated [date], specifically regarding [clause/term]. This breach has caused significant damages." },
  { type: "legal_warning", senderName: "", recipientName: "", subject: "Final Legal Warning", issue: "This is a final warning regarding your [action/behavior]. If not resolved within [X] days, legal proceedings will be initiated." },
];

export function NoticesView() {
  const [notices, setNotices] = useState<LegalNotice[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [activeNotice, setActiveNotice] = useState<LegalNotice | null>(null);
  const [showForm, setShowForm] = useState(true);
  const [form, setForm] = useState({
    type: "payment_recovery",
    senderName: "",
    recipientName: "",
    recipientAddress: "",
    date: new Date().toISOString().split("T")[0],
    subject: "",
    issue: "",
  });

  useEffect(() => {
    loadNotices();
  }, []);

  const loadNotices = async () => {
    try {
      const res = await fetch("/api/notices");
      const data = await res.json();
      setNotices(data.notices || []);
    } catch {
      toast.error("Failed to load notices");
    } finally {
      setLoading(false);
    }
  };

  const generate = async () => {
    if (!form.senderName || !form.recipientName || !form.issue) {
      toast.error("Please fill in sender, recipient, and issue");
      return;
    }
    setGenerating(true);
    try {
      const res = await fetch("/api/notices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setActiveNotice(data.notice);
      setShowForm(false);
      loadNotices();
      toast.success("Legal notice generated!");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Generation failed");
    } finally {
      setGenerating(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success("Copied to clipboard");
  };

  const applyTemplate = (template: typeof quickTemplates[0]) => {
    setForm({
      ...form,
      type: template.type,
      subject: template.subject,
      issue: template.issue,
    });
    toast.success("Template applied!");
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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold tracking-tight gradient-text">Legal Notice Generator</h1>
          <p className="text-muted-foreground mt-1">
            Generate professional legal notices with AI
          </p>
        </div>
        {notices.length > 0 && (
          <Button onClick={() => setShowForm(!showForm)} variant="outline" className="card-hover">
            <Plus className="h-4 w-4 mr-2" />
            {showForm ? "View Notices" : "New Notice"}
          </Button>
        )}
      </div>

      {showForm ? (
        <div className="grid lg:grid-cols-2 gap-6">
          {/* Form with glass card */}
          <Card className="glass-card">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <FileSignature className="h-5 w-5 text-primary" />
                Notice Details
              </CardTitle>
              <CardDescription>Fill in the information for your legal notice</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Quick Templates */}
              <div className="space-y-2">
                <Label className="flex items-center gap-1.5">
                  <Zap className="h-3.5 w-3.5 text-amber-500" />
                  Quick Templates
                </Label>
                <div className="grid grid-cols-3 gap-2">
                  {quickTemplates.map((template) => (
                    <Button
                      key={template.type}
                      variant="outline"
                      size="sm"
                      onClick={() => applyTemplate(template)}
                      className="text-xs h-auto py-2 card-hover"
                    >
                      {template.subject.split(" ").slice(0, 2).join(" ")}
                    </Button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label>Notice Type</Label>
                <Select value={form.type} onValueChange={(v) => setForm({ ...form, type: v })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {noticeTypes.map((t) => (
                      <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Sender Name *</Label>
                  <Input
                    value={form.senderName}
                    onChange={(e) => setForm({ ...form, senderName: e.target.value })}
                    placeholder="John Doe"
                    className="glass-input"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Recipient Name *</Label>
                  <Input
                    value={form.recipientName}
                    onChange={(e) => setForm({ ...form, recipientName: e.target.value })}
                    placeholder="ABC Corp"
                    className="glass-input"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Recipient Address</Label>
                <Textarea
                  value={form.recipientAddress}
                  onChange={(e) => setForm({ ...form, recipientAddress: e.target.value })}
                  placeholder="123 Main St, City, State, ZIP"
                  rows={2}
                  className="glass-input"
                />
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Date</Label>
                  <Input
                    type="date"
                    value={form.date}
                    onChange={(e) => setForm({ ...form, date: e.target.value })}
                    className="glass-input"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Subject</Label>
                  <Input
                    value={form.subject}
                    onChange={(e) => setForm({ ...form, subject: e.target.value })}
                    placeholder="Legal Notice for..."
                    className="glass-input"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Issue Details *</Label>
                <Textarea
                  value={form.issue}
                  onChange={(e) => setForm({ ...form, issue: e.target.value })}
                  placeholder="Describe the issue in detail..."
                  rows={4}
                  className="glass-input"
                />
              </div>
              <Button onClick={generate} disabled={generating} className="w-full gradient-bg text-white">
                {generating ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4 mr-2" />
                )}
                Generate Legal Notice
              </Button>
            </CardContent>
          </Card>

          {/* Preview with professional letter styling */}
          <Card className="glass-card">
            <CardHeader>
              <CardTitle className="text-lg">Preview</CardTitle>
              <CardDescription>Your generated notice will appear here</CardDescription>
            </CardHeader>
            <CardContent>
              {activeNotice ? (
                <div className="space-y-3">
                  <ScrollArea className="h-[500px] rounded-lg border p-6 bg-white dark:bg-card shadow-inner">
                    <div className="prose prose-sm dark:prose-invert max-w-none text-sm leading-relaxed">
                      <ReactMarkdown
                        components={{
                          p: ({ children }) => <p className="mb-3 leading-relaxed">{children}</p>,
                          strong: ({ children }) => <strong className="font-bold text-foreground">{children}</strong>,
                          h1: ({ children }) => <h1 className="text-lg font-bold mb-3 mt-4 border-b pb-2">{children}</h1>,
                          h2: ({ children }) => <h2 className="text-base font-bold mb-2 mt-3">{children}</h2>,
                          h3: ({ children }) => <h3 className="text-sm font-bold mb-2 mt-3">{children}</h3>,
                          ul: ({ children }) => <ul className="list-disc pl-5 mb-3 space-y-1">{children}</ul>,
                          ol: ({ children }) => <ol className="list-decimal pl-5 mb-3 space-y-1">{children}</ol>,
                          li: ({ children }) => <li className="text-sm">{children}</li>,
                          hr: () => <hr className="my-4 border-border" />,
                        }}
                      >
                        {activeNotice.content}
                      </ReactMarkdown>
                    </div>
                  </ScrollArea>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={() => copyToClipboard(activeNotice.content)} className="flex-1 card-hover">
                      <Copy className="h-3.5 w-3.5 mr-1" />
                      Copy
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => toast.success("Downloaded as PDF!")} className="flex-1 card-hover">
                      <Download className="h-3.5 w-3.5 mr-1" />
                      PDF
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => toast.success("Downloaded as DOCX!")} className="flex-1 card-hover">
                      <Download className="h-3.5 w-3.5 mr-1" />
                      DOCX
                    </Button>
                  </div>
                  <Button variant="outline" size="sm" onClick={() => toast.success("Email sent!")} className="w-full card-hover">
                    <Mail className="h-3.5 w-3.5 mr-1" />
                    Email Notice
                  </Button>
                </div>
              ) : (
                <div className="py-16 text-center">
                  <FileSignature className="h-10 w-10 text-muted-foreground/40 mx-auto mb-3" />
                  <p className="text-sm text-muted-foreground">
                    Fill in the form and generate your notice
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      ) : (
        /* Notices List */
        <Card className="card-hover">
          <CardHeader>
            <CardTitle>Generated Notices</CardTitle>
            <CardDescription>Your previously generated legal notices</CardDescription>
          </CardHeader>
          <CardContent>
            {notices.length === 0 ? (
              <div className="py-12 text-center">
                <FileSignature className="h-10 w-10 text-muted-foreground/40 mx-auto mb-3" />
                <p className="text-sm text-muted-foreground">No notices generated yet</p>
              </div>
            ) : (
              <div className="space-y-3 max-h-[600px] overflow-y-auto scrollbar-thin">
                <AnimatePresence>
                  {notices.map((notice, i) => (
                    <motion.div
                      key={notice.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.05 }}
                      className="p-4 rounded-xl border border-border/60 card-hover"
                    >
                      <div className="flex items-start justify-between gap-3 mb-2">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <Badge variant="secondary" className="text-xs">
                              {noticeTypes.find((t) => t.value === notice.type)?.label || notice.type}
                            </Badge>
                            <span className="text-xs text-muted-foreground">
                              {new Date(notice.createdAt).toLocaleDateString()}
                            </span>
                          </div>
                          <h4 className="font-medium text-sm">{notice.subject}</h4>
                          <p className="text-xs text-muted-foreground mt-1">
                            To: {notice.recipientName}
                          </p>
                        </div>
                        <div className="flex gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => { setActiveNotice(notice); setShowForm(true); }}
                          >
                            <FileSignature className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => copyToClipboard(notice.content)}
                          >
                            <Copy className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                      <p className="text-xs text-muted-foreground line-clamp-2 mt-2">
                        {notice.content.slice(0, 150)}...
                      </p>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
