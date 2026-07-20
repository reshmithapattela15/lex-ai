"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  HelpCircle,
  Search,
  BookOpen,
  MessageCircle,
  Clock,
  ArrowRight,
  Loader2,
  Send,
  Mail,
  MessageSquare,
  Keyboard,
  Activity,
  CheckCircle2,
  FileText,
  ShieldAlert,
  Sparkles,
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { toast } from "sonner";

// ---------- Types ----------
interface HelpData {
  articles: Article[];
  faqs: FAQ[];
  systemStatus: ServiceStatus[];
}

interface Article {
  id: string;
  title: string;
  description: string;
  readTime: string;
  category: string;
  icon: typeof BookOpen;
}

interface FAQ {
  id: string;
  question: string;
  answer: string;
}

interface ServiceStatus {
  name: string;
  status: "operational" | "degraded" | "down";
}

interface ContactForm {
  name: string;
  email: string;
  subject: string;
  message: string;
}

// Pick an icon for an article based on its category. The API does not return
// icons, so we derive one deterministically for nicer rendering.
function iconForCategory(category: string): Article["icon"] {
  const c = (category || "").toLowerCase();
  if (c.includes("risk")) return ShieldAlert;
  if (c.includes("ai")) return Sparkles;
  if (c.includes("practice") || c.includes("best")) return FileText;
  if (c.includes("start") || c.includes("getting")) return BookOpen;
  return BookOpen;
}

const KEYBOARD_SHORTCUTS = [
  { keys: ["⌘", "K"], description: "Open command palette" },
  { keys: ["⌘", "N"], description: "New document" },
  { keys: ["⌘", "U"], description: "Upload file" },
];

const DEFAULT_SYSTEM_STATUS: ServiceStatus[] = [];

// ---------- Component ----------
export function HelpView() {
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [faqs, setFaqs] = useState<FAQ[]>([]);
  const [articles, setArticles] = useState<Article[]>([]);
  const [systemStatus, setSystemStatus] = useState<ServiceStatus[]>(DEFAULT_SYSTEM_STATUS);
  const [sending, setSending] = useState(false);
  const [contactForm, setContactForm] = useState<ContactForm>({
    name: "",
    email: "",
    subject: "",
    message: "",
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const res = await fetch("/api/help");
      if (res.ok) {
        const data: HelpData = await res.json();
        setFaqs(data.faqs ?? []);
        setArticles(
          (data.articles ?? []).map((a) => ({
            ...a,
            icon: iconForCategory(a.category),
          }))
        );
        setSystemStatus(data.systemStatus ?? []);
      }
      // Also try to prefill user info
      const meRes = await fetch("/api/auth/me");
      if (meRes.ok) {
        const meData = await meRes.json();
        if (meData.user) {
          setContactForm((prev) => ({
            ...prev,
            name: meData.user.name || prev.name,
            email: meData.user.email || prev.email,
          }));
        }
      }
    } catch {
      // Leave state empty — the UI shows proper empty states
    } finally {
      setLoading(false);
    }
  };

  const handleSend = async () => {
    if (!contactForm.name.trim() || !contactForm.email.trim() || !contactForm.subject || !contactForm.message.trim()) {
      toast.error("Please fill in all fields");
      return;
    }
    setSending(true);
    try {
      const res = await fetch("/api/help", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(contactForm),
      });
      if (!res.ok) throw new Error("Failed");
      const data = await res.json();
      toast.success(`Message sent! Ticket #${data.ticketId}`);
      setContactForm((prev) => ({ ...prev, subject: "", message: "" }));
    } catch {
      toast.error("Failed to send message. Please try again.");
    } finally {
      setSending(false);
    }
  };

  const filteredFaqs = searchQuery.trim()
    ? faqs.filter(
        (faq) =>
          faq.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
          faq.answer.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : faqs;

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <h1 className="text-3xl lg:text-4xl font-bold tracking-tight text-gradient-animated">
          Help Center
        </h1>
        <p className="text-muted-foreground mt-2 text-lg">
          Find answers, get support, and learn how to make the most of LexAI
        </p>
      </motion.div>

      {/* Search Bar */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1, duration: 0.4 }}
        className="relative"
      >
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
        <Input
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search FAQs, articles, and resources..."
          className="glass-input pl-12 h-12 text-base rounded-xl"
        />
      </motion.div>

      {/* Quick Stats (derived from real data) */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Knowledge Articles", value: String(articles.length), icon: BookOpen, gradient: "gradient-warm" },
          { label: "FAQs", value: String(faqs.length), icon: MessageCircle, gradient: "gradient-sunset" },
          { label: "Services Online", value: `${systemStatus.filter((s) => s.status === "operational").length}/${systemStatus.length || 0}`, icon: Activity, gradient: "gradient-cool" },
          { label: "Support", value: "24/7", icon: Clock, gradient: "gradient-bg" },
        ].map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.15 + i * 0.05, duration: 0.4 }}
          >
            <Card className="card-hover card-glow text-center">
              <CardContent className="p-5">
                <div className={`inline-flex h-10 w-10 items-center justify-center rounded-lg ${stat.gradient} text-white mb-3`}>
                  <stat.icon className="h-5 w-5" />
                </div>
                <p className="text-2xl font-bold">{stat.value}</p>
                <p className="text-xs text-muted-foreground mt-1">{stat.label}</p>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Featured Articles */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.5 }}
      >
        <h2 className="text-xl font-semibold mb-4 gradient-text">Featured Articles</h2>
        {articles.length === 0 ? (
          <Card className="glass-card">
            <CardContent className="flex flex-col items-center justify-center text-center py-12 px-6">
              <BookOpen className="h-10 w-10 text-muted-foreground/40 mb-3" />
              <p className="text-sm font-medium">No articles available yet</p>
              <p className="text-xs text-muted-foreground mt-1 max-w-sm">
                We&apos;re putting the finishing touches on our knowledge base.
                In the meantime, use the contact form below to reach our support team.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {articles.map((article, i) => (
              <motion.div
                key={article.id}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 + i * 0.08, duration: 0.4 }}
              >
                <Card className="card-hover card-glow h-full flex flex-col">
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg gradient-warm text-white shrink-0">
                        <article.icon className="h-4 w-4" />
                      </div>
                      <Badge variant="secondary" className="text-xs">
                        {article.readTime}
                      </Badge>
                    </div>
                    <CardTitle className="text-sm leading-snug">{article.title}</CardTitle>
                    <CardDescription className="text-xs line-clamp-3">
                      {article.description}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="mt-auto pt-0">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="w-full text-primary hover:text-primary/80"
                      onClick={() => toast.info(`Opening "${article.title}"...`)}
                    >
                      Read More
                      <ArrowRight className="h-3.5 w-3.5 ml-1" />
                    </Button>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        )}
      </motion.div>

      {/* FAQ Accordion */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.5 }}
      >
        <h2 className="text-xl font-semibold mb-4 gradient-text">
          Frequently Asked Questions
        </h2>
        <Card className="glass-card">
          <CardContent className="p-4 md:p-6">
            {filteredFaqs.length === 0 ? (
              <div className="text-center py-10">
                <HelpCircle className="h-10 w-10 text-muted-foreground/40 mx-auto mb-3" />
                <p className="text-sm text-muted-foreground">
                  {searchQuery.trim()
                    ? `No FAQs match "${searchQuery}". Try a different search term.`
                    : "No FAQs available yet. Use the contact form below to ask a question."}
                </p>
              </div>
            ) : (
              <Accordion type="multiple" className="w-full">
                {filteredFaqs.map((faq, i) => (
                  <AccordionItem key={faq.id} value={faq.id}>
                    <AccordionTrigger className="text-sm text-left hover:no-underline hover:text-primary transition-colors">
                      <span className="flex items-center gap-2">
                        <span className="text-xs text-muted-foreground font-mono w-5 shrink-0">
                          {String(i + 1).padStart(2, "0")}
                        </span>
                        {faq.question}
                      </span>
                    </AccordionTrigger>
                    <AccordionContent className="text-sm text-muted-foreground leading-relaxed pl-7">
                      {faq.answer}
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* Contact Support + Side Panels */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Contact Form */}
        <motion.div
          className="lg:col-span-2"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
        >
          <h2 className="text-xl font-semibold mb-4 gradient-text">Contact Support</h2>
          <Card className="glass-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-3 text-base">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg gradient-bg text-white shrink-0">
                  <MessageCircle className="h-4 w-4" />
                </div>
                Send us a message
              </CardTitle>
              <CardDescription>
                Our support team typically responds within 2 hours during business hours
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="help-name">Name</Label>
                  <Input
                    id="help-name"
                    value={contactForm.name}
                    onChange={(e) =>
                      setContactForm({ ...contactForm, name: e.target.value })
                    }
                    placeholder="Your name"
                    className="glass-input"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="help-email">Email</Label>
                  <Input
                    id="help-email"
                    type="email"
                    value={contactForm.email}
                    onChange={(e) =>
                      setContactForm({ ...contactForm, email: e.target.value })
                    }
                    placeholder="you@example.com"
                    className="glass-input"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Subject</Label>
                <Select
                  value={contactForm.subject}
                  onValueChange={(v) =>
                    setContactForm({ ...contactForm, subject: v })
                  }
                >
                  <SelectTrigger className="glass-input">
                    <SelectValue placeholder="Select a subject" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="general">General Inquiry</SelectItem>
                    <SelectItem value="technical">Technical Issue</SelectItem>
                    <SelectItem value="feature">Feature Request</SelectItem>
                    <SelectItem value="billing">Billing Question</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="help-message">Message</Label>
                <Textarea
                  id="help-message"
                  value={contactForm.message}
                  onChange={(e) =>
                    setContactForm({ ...contactForm, message: e.target.value })
                  }
                  placeholder="Describe your issue or question..."
                  rows={5}
                  className="glass-input resize-none"
                />
              </div>
              <Button
                onClick={handleSend}
                disabled={sending}
                className="w-full gradient-bg text-white shadow-lg shadow-primary/20"
              >
                {sending ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Send className="h-4 w-4 mr-2" />
                )}
                Send Message
              </Button>
            </CardContent>
          </Card>
        </motion.div>

        {/* Side Panels */}
        <div className="space-y-6">
          {/* Alternative Contact */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
          >
            <Card className="card-hover">
              <CardHeader>
                <CardTitle className="flex items-center gap-3 text-base">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg gradient-cool text-white shrink-0">
                    <Mail className="h-4 w-4" />
                  </div>
                  Other Ways to Reach Us
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
                  <Mail className="h-4 w-4 text-primary shrink-0" />
                  <div>
                    <p className="text-xs text-muted-foreground">Email</p>
                    <p className="text-sm font-medium">support@lexai.app</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
                  <MessageSquare className="h-4 w-4 text-emerald-500 shrink-0" />
                  <div className="flex-1">
                    <p className="text-xs text-muted-foreground">Live Chat</p>
                    <p className="text-sm font-medium">Available 24/7</p>
                  </div>
                  <Badge className="gradient-bg text-white text-xs badge-pulse">
                    Online
                  </Badge>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Keyboard Shortcuts */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1, duration: 0.5 }}
          >
            <Card className="card-hover">
              <CardHeader>
                <CardTitle className="flex items-center gap-3 text-base">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg gradient-sunset text-white shrink-0">
                    <Keyboard className="h-4 w-4" />
                  </div>
                  Keyboard Shortcuts
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {KEYBOARD_SHORTCUTS.map((shortcut) => (
                  <div
                    key={shortcut.description}
                    className="flex items-center justify-between py-1"
                  >
                    <span className="text-sm text-muted-foreground">
                      {shortcut.description}
                    </span>
                    <div className="flex gap-1">
                      {shortcut.keys.map((key, ki) => (
                        <kbd
                          key={ki}
                          className="inline-flex h-6 min-w-6 items-center justify-center rounded border bg-muted px-1.5 font-mono text-xs text-muted-foreground"
                        >
                          {key}
                        </kbd>
                      ))}
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </motion.div>

          {/* System Status */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2, duration: 0.5 }}
          >
            <Card className="card-hover">
              <CardHeader>
                <CardTitle className="flex items-center gap-3 text-base">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg gradient-bg text-white shrink-0">
                    <Activity className="h-4 w-4" />
                  </div>
                  System Status
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {systemStatus.length === 0 ? (
                  <div className="text-center py-6">
                    <Activity className="h-8 w-8 text-muted-foreground/40 mx-auto mb-2" />
                    <p className="text-sm text-muted-foreground">
                      System status is being checked. Please wait…
                    </p>
                  </div>
                ) : (
                  <>
                    {systemStatus.map((service) => (
                      <div
                        key={service.name}
                        className="flex items-center justify-between py-1"
                      >
                        <span className="text-sm text-muted-foreground">
                          {service.name}
                        </span>
                        <div className="flex items-center gap-2">
                          <span
                            className={`h-2 w-2 rounded-full ${
                              service.status === "operational"
                                ? "bg-emerald-500"
                                : service.status === "degraded"
                                ? "bg-amber-500"
                                : "bg-red-500"
                            } ${service.status === "operational" ? "animate-pulse" : ""}`}
                          />
                          <span
                            className={`text-xs font-medium ${
                              service.status === "operational"
                                ? "text-emerald-600 dark:text-emerald-400"
                                : service.status === "degraded"
                                ? "text-amber-600 dark:text-amber-400"
                                : "text-red-600 dark:text-red-400"
                            }`}
                          >
                            {service.status === "operational"
                              ? "Operational"
                              : service.status === "degraded"
                              ? "Degraded"
                              : "Down"}
                          </span>
                        </div>
                      </div>
                    ))}
                    <div className="flex items-center gap-2 pt-2 border-t border-border/40">
                      <CheckCircle2
                        className={`h-4 w-4 ${
                          systemStatus.every((s) => s.status === "operational")
                            ? "text-emerald-500"
                            : "text-amber-500"
                        }`}
                      />
                      <span
                        className={`text-xs font-medium ${
                          systemStatus.every((s) => s.status === "operational")
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-amber-600 dark:text-amber-400"
                        }`}
                      >
                        {systemStatus.every((s) => s.status === "operational")
                          ? "All systems operational"
                          : "Some services are degraded"}
                      </span>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
