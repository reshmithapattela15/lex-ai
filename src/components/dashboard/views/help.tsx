"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  HelpCircle,
  Search,
  BookOpen,
  Video,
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

// ---------- Constants ----------
const FEATURED_ARTICLES: Article[] = [
  {
    id: "art-1",
    title: "Getting Started with LexAI",
    description:
      "A step-by-step guide to setting up your account, uploading your first document, and navigating the dashboard with ease.",
    readTime: "5 min",
    category: "Getting Started",
    icon: BookOpen,
  },
  {
    id: "art-2",
    title: "Understanding Risk Scores",
    description:
      "Learn how LexAI's AI-powered risk detection analyzes clauses and assigns risk scores to help you identify potential issues.",
    readTime: "7 min",
    category: "AI Features",
    icon: ShieldAlert,
  },
  {
    id: "art-3",
    title: "Contract Review Best Practices",
    description:
      "Tips and strategies for conducting thorough contract reviews using LexAI's intelligent analysis and comparison tools.",
    readTime: "6 min",
    category: "Best Practices",
    icon: FileText,
  },
  {
    id: "art-4",
    title: "AI Chat Tips & Tricks",
    description:
      "Get the most from LexAI's AI chat with prompt engineering tips, context setting, and advanced conversation techniques.",
    readTime: "4 min",
    category: "AI Features",
    icon: Sparkles,
  },
];

const DEFAULT_FAQS: FAQ[] = [
  {
    id: "faq-1",
    question: "How do I upload a document?",
    answer:
      "Navigate to the Upload Documents section from the sidebar, then drag and drop your files or click the upload area to browse. Supported formats include PDF, DOCX, TXT, and RTF. Your document will be processed and analyzed automatically once uploaded.",
  },
  {
    id: "faq-2",
    question: "What file formats are supported?",
    answer:
      "LexAI supports PDF, DOCX, DOC, TXT, RTF, and ODT file formats. For best results, we recommend using PDF or DOCX files which preserve formatting and structure. Image-based PDFs are processed using OCR technology.",
  },
  {
    id: "faq-3",
    question: "How does AI risk detection work?",
    answer:
      "Our AI analyzes each clause in your document against a trained model of legal risk patterns. It evaluates factors like ambiguous language, unfavorable terms, missing protections, and regulatory compliance. Each risk is categorized and assigned a severity score from low to critical.",
  },
  {
    id: "faq-4",
    question: "Can I compare two contracts?",
    answer:
      "Yes! Use the Compare Contracts tool from the sidebar. Select two documents from your library, and LexAI will generate a side-by-side comparison highlighting differences in clauses, terms, obligations, and risk levels. You can export the comparison as a detailed report.",
  },
  {
    id: "faq-5",
    question: "How accurate is the legal dictionary?",
    answer:
      "Our legal dictionary contains over 25,000 terms curated by legal professionals and updated regularly. It covers terms from multiple jurisdictions and includes contextual usage examples. Accuracy is maintained through regular reviews by our legal advisory board.",
  },
  {
    id: "faq-6",
    question: "Is my data secure and encrypted?",
    answer:
      "Absolutely. All documents are encrypted at rest using AES-256 and in transit using TLS 1.3. We are SOC 2 Type II compliant and follow strict data handling procedures. Your documents are never shared with third parties, and you can delete them at any time.",
  },
  {
    id: "faq-7",
    question: "Can I translate documents to other languages?",
    answer:
      "Yes, LexAI supports translation of legal documents to over 15 languages including Spanish, French, German, Hindi, and Mandarin. The Translation tool preserves legal terminology and formatting. Pro and Enterprise plans include unlimited translations.",
  },
  {
    id: "faq-8",
    question: "How do I generate a legal notice?",
    answer:
      "Go to the Legal Notices section from the sidebar, select the type of notice you need (e.g., cease and desist, breach of contract, demand letter), fill in the required details, and LexAI will draft a professional notice. You can customize and export it as PDF.",
  },
  {
    id: "faq-9",
    question: "What's included in the Pro plan?",
    answer:
      "The Pro plan includes 100 documents per month, 1,000 AI chat messages, 100 risk scans, 2 GB storage, advanced AI risk detection, case law search, priority email support, and document translation. It's designed for legal professionals and small firms.",
  },
  {
    id: "faq-10",
    question: "How do I cancel my subscription?",
    answer:
      "Go to Billing in your account settings and click 'Cancel Subscription'. Your access continues until the end of the current billing period. You can reactivate anytime. Your documents and data are retained for 30 days after cancellation for easy reinstatement.",
  },
  {
    id: "faq-11",
    question: "Can I share documents with my team?",
    answer:
      "Yes, the Document Sharing feature allows you to share documents with team members. Pro and Enterprise plans support team workspaces with role-based permissions. You can set view-only or edit access and track who has viewed or modified shared documents.",
  },
  {
    id: "faq-12",
    question: "How do I search case law?",
    answer:
      "Use the Case Law Search tool from the sidebar. Enter keywords, case names, or legal concepts, and LexAI will search across multiple jurisdictions. You can filter by court, date range, and relevance. Results include case summaries and key holdings.",
  },
  {
    id: "faq-13",
    question: "What jurisdictions are supported?",
    answer:
      "LexAI currently supports United States (federal and all 50 states), United Kingdom, India, Canada, and Australia. We're continuously expanding our jurisdiction coverage. Enterprise plans can request support for additional jurisdictions.",
  },
  {
    id: "faq-14",
    question: "How do I customize a template?",
    answer:
      "Browse the Templates section and select a template that matches your needs. Click 'Customize' to open the editor where you can modify clauses, terms, and formatting. Save your customized version for future use or share it with your team.",
  },
  {
    id: "faq-15",
    question: "Can I export documents as PDF?",
    answer:
      "Yes, all documents, reports, and generated notices can be exported as PDF. You can also export to DOCX format. The export preserves formatting, headers, and any annotations. Batch export is available for Pro and Enterprise plans.",
  },
];

const QUICK_STATS = [
  { label: "Knowledge Articles", value: "120+", icon: BookOpen, gradient: "gradient-warm" },
  { label: "Video Tutorials", value: "45", icon: Video, gradient: "gradient-cool" },
  { label: "FAQs", value: "85", icon: MessageCircle, gradient: "gradient-sunset" },
  { label: "Avg Response Time", value: "<2h", icon: Clock, gradient: "gradient-bg" },
];

const KEYBOARD_SHORTCUTS = [
  { keys: ["⌘", "K"], description: "Open command palette" },
  { keys: ["⌘", "N"], description: "New document" },
  { keys: ["⌘", "U"], description: "Upload file" },
];

const DEFAULT_SYSTEM_STATUS: ServiceStatus[] = [
  { name: "AI Engine", status: "operational" },
  { name: "Document Processing", status: "operational" },
  { name: "Search Service", status: "operational" },
  { name: "API Gateway", status: "operational" },
  { name: "Storage", status: "operational" },
];

// ---------- Component ----------
export function HelpView() {
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [faqs, setFaqs] = useState<FAQ[]>(DEFAULT_FAQS);
  const [articles] = useState<Article[]>(FEATURED_ARTICLES);
  const [systemStatus] = useState<ServiceStatus[]>(DEFAULT_SYSTEM_STATUS);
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
        if (data.faqs?.length) setFaqs(data.faqs);
        if (data.articles?.length) {
          // Articles from API would replace, but we use default for now
        }
        if (data.systemStatus?.length) {
          // System status from API would replace, but we use default for now
        }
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
      // Use defaults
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

      {/* Quick Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {QUICK_STATS.map((stat, i) => (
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
                  No FAQs match &ldquo;{searchQuery}&rdquo;. Try a different search term.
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
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  <span className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                    All systems operational
                  </span>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
