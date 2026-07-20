"use client";

import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useTheme } from "next-themes";
import { useMounted } from "@/hooks/use-mounted";
import {
  Scale,
  Menu,
  X,
  Moon,
  Sun,
  FileText,
  ShieldCheck,
  GitCompare,
  Search,
  FileWarning,
  MessageSquare,
  Sparkles,
  Clock,
  Languages,
  TrendingUp,
  Bell,
  CheckCircle2,
  ArrowRight,
  ChevronDown,
  Star,
  Zap,
  Lock,
  Globe,
  Users,
  Building2,
  Briefcase,
  Landmark,
  Quote,
  Play,
  Upload,
  Brain,
  FileSearch,
  Gavel,
  BookOpen,
  Eye,
  ChevronRight,
  Monitor,
  Activity,
  Database,
  Heart,
  ArrowUpRight,
  CircleDot,
  Shield,
  TrendingDown,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { useAppStore } from "@/lib/store";

const navLinks = [
  { label: "Features", href: "#features" },
  { label: "How it Works", href: "#how" },
  { label: "Industries", href: "#industries" },
  { label: "Pricing", href: "#pricing" },
  { label: "FAQ", href: "#faq" },
];

const features = [
  {
    icon: FileSearch,
    title: "Document Intelligence",
    desc: "AI automatically extracts title, parties, dates, jurisdiction, payment terms and more from any contract.",
    color: "from-amber-500/20 to-orange-500/20",
  },
  {
    icon: Brain,
    title: "AI Contract Explanation",
    desc: "Every clause explained in plain English. Understand what you're signing without a law degree.",
    color: "from-emerald-500/20 to-green-500/20",
  },
  {
    icon: FileWarning,
    title: "Risk Detection",
    desc: "Spot missing signatures, unclear payments, unlimited liability and hidden obligations instantly.",
    color: "from-red-500/20 to-rose-500/20",
  },
  {
    icon: GitCompare,
    title: "Contract Comparison",
    desc: "Upload two contracts and see clause-by-clause differences highlighted in color.",
    color: "from-yellow-500/20 to-amber-500/20",
  },
  {
    icon: Search,
    title: "Case Law Search",
    desc: "Search previous legal cases across contract, employment, IP, property and corporate law.",
    color: "from-stone-500/20 to-amber-500/20",
  },
  {
    icon: MessageSquare,
    title: "AI Chat with Documents",
    desc: "Ask questions about your contracts and get answers grounded only in your uploaded documents.",
    color: "from-teal-500/20 to-emerald-500/20",
  },
  {
    icon: Sparkles,
    title: "Clause Suggestions",
    desc: "Generate professional NDA, Force Majeure, Arbitration and Termination clauses instantly.",
    color: "from-orange-500/20 to-red-500/20",
  },
  {
    icon: Clock,
    title: "AI Timeline",
    desc: "Visualize contract start, renewal, payment and termination dates in a clean timeline.",
    color: "from-amber-500/20 to-yellow-500/20",
  },
  {
    icon: Languages,
    title: "Document Translation",
    desc: "Translate contracts to Hindi, Telugu, French, German, Spanish while preserving legal meaning.",
    color: "from-lime-500/20 to-emerald-500/20",
  },
];

const steps = [
  {
    icon: Upload,
    step: "01",
    title: "Upload Your Contract",
    desc: "Drag and drop PDF, DOCX or TXT files. Our secure system processes them in seconds.",
  },
  {
    icon: Brain,
    step: "02",
    title: "AI Analyzes Everything",
    desc: "LexAI extracts metadata, explains clauses, detects risks and builds a timeline automatically.",
  },
  {
    icon: TrendingUp,
    step: "03",
    title: "Review & Act",
    desc: "Get risk reports, chat with your documents, generate notices and export professional reports.",
  },
];

const industries = [
  { icon: Briefcase, name: "Law Firms", desc: "Review contracts 10x faster" },
  { icon: Building2, name: "Corporate Legal", desc: "Standardize contract review" },
  { icon: Users, name: "Startups", desc: "Legal help without the cost" },
  { icon: Landmark, name: "Government", desc: "Compliant document handling" },
  { icon: Globe, name: "Enterprises", desc: "Scale legal operations" },
  { icon: FileText, name: "Freelancers", desc: "Understand every clause" },
];

const plans = [
  {
    name: "Starter",
    price: "$0",
    period: "/month",
    desc: "Perfect for trying out LexAI",
    features: [
      "5 documents per month",
      "Basic clause explanation",
      "Risk detection (limited)",
      "AI chat (50 messages)",
      "Community support",
    ],
    cta: "Get Started Free",
    highlighted: false,
  },
  {
    name: "Professional",
    price: "$49",
    period: "/month",
    desc: "For lawyers and small firms",
    features: [
      "Unlimited documents",
      "Advanced clause explanation",
      "Full risk detection & reports",
      "Unlimited AI chat",
      "Contract comparison",
      "Case law search",
      "Legal notice generator",
      "Priority support",
    ],
    cta: "Start Pro Trial",
    highlighted: true,
  },
  {
    name: "Enterprise",
    price: "Custom",
    period: "",
    desc: "For large legal teams",
    features: [
      "Everything in Professional",
      "Team workspace",
      "Role-based access control",
      "Real-time collaboration",
      "Version history & comments",
      "Custom AI training",
      "Dedicated account manager",
      "SLA & compliance",
    ],
    cta: "Contact Sales",
    highlighted: false,
  },
];

const testimonials = [
  {
    name: "Priya Sharma",
    role: "Partner, Sharma & Associates",
    content:
      "LexAI has transformed how our firm reviews contracts. What used to take 3 hours now takes 20 minutes, and we catch risks we would have missed.",
    rating: 5,
  },
  {
    name: "Rajesh Kumar",
    role: "General Counsel, TechCorp",
    content:
      "The risk detection feature alone has saved us from three potentially dangerous contracts. The plain-English explanations are incredibly accurate.",
    rating: 5,
  },
  {
    name: "Anita Desai",
    role: "Founder, LegalStart",
    content:
      "As a startup founder without a legal team, LexAI gives me confidence to sign contracts. The AI chat feature is like having a lawyer on call 24/7.",
    rating: 5,
  },
  {
    name: "Vikram Singh",
    role: "Senior Lawyer, Singh Legal",
    content:
      "The contract comparison tool is brilliant. Comparing redlines used to be tedious—now it's instant and the highlighting is spot on.",
    rating: 5,
  },
  {
    name: "Meera Iyer",
    role: "Legal Ops Head, FinServe",
    content:
      "We deployed LexAI across our 40-person legal team. Productivity is up 60% and our junior lawyers learn faster with the clause explanations.",
    rating: 5,
  },
  {
    name: "Arjun Patel",
    role: "Compliance Officer, MedCorp",
    content:
      "The case law search is faster than any database I've used. Finding relevant precedents used to take hours—now it's seconds.",
    rating: 5,
  },
];

const faqs = [
  {
    q: "How does LexAI analyze legal documents?",
    a: "LexAI uses advanced large language models fine-tuned on legal text. When you upload a document, our AI extracts metadata, breaks down each clause, explains it in plain English, and scans for common legal risks—all in seconds.",
  },
  {
    q: "Is my data secure and confidential?",
    a: "Absolutely. All documents are encrypted in transit and at rest. We never use your documents to train our models, and you can delete your data at any time. We're SOC 2 compliant and offer enterprise-grade security.",
  },
  {
    q: "What file formats are supported?",
    a: "LexAI supports PDF, DOCX, and TXT files. You can drag and drop multiple files at once, and our OCR technology can even read scanned PDFs and image-based documents.",
  },
  {
    q: "Can LexAI replace my lawyer?",
    a: "No—LexAI is designed to augment legal professionals, not replace them. It helps you understand contracts faster and catch potential risks, but you should always consult a qualified lawyer for important legal decisions.",
  },
  {
    q: "How accurate is the risk detection?",
    a: "Our AI is trained on thousands of contracts and legal documents. While no system is perfect, LexAI catches the vast majority of common contract risks including missing signatures, unclear payment terms, unlimited liability, and termination pitfalls.",
  },
  {
    q: "Can I cancel my subscription anytime?",
    a: "Yes. You can upgrade, downgrade, or cancel your subscription at any time from your dashboard. There are no long-term contracts or cancellation fees.",
  },
  {
    q: "Do you support languages other than English?",
    a: "Yes. LexAI can translate contracts into Hindi, Telugu, French, German, and Spanish while preserving the legal meaning. We're continuously adding more languages.",
  },
  {
    q: "Is there a free trial?",
    a: "Our Starter plan is free forever with limited features. Professional and Enterprise plans come with a 14-day free trial—no credit card required.",
  },
];

/* ───────── A. Trust Logos ───────── */
const trustLogos = [
  "Baker & McKenzie",
  "Clifford Chance",
  "Allen & Overy",
  "Freshfields",
  "Linklaters",
  "Norton Rose",
];

/* ───────── C. Security Badges ───────── */
const securityBadges = [
  { label: "SOC 2 Type II", icon: Shield },
  { label: "GDPR Compliant", icon: ShieldCheck },
  { label: "256-bit Encryption", icon: Lock },
  { label: "HIPAA Ready", icon: Shield },
];

/* ───────── animated counter hook ───────── */
function useCountUp(target: number, duration = 2000, startOnView = true) {
  const [count, setCount] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const started = useRef(false);

  useEffect(() => {
    if (!startOnView) {
      // Start immediately on mount
      if (started.current) return;
      started.current = true;
      const startTime = performance.now();
      const step = (now: number) => {
        const elapsed = now - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        setCount(Math.floor(eased * target));
        if (progress < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
      return;
    }

    // Use IntersectionObserver directly for robust inView detection
    const node = ref.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && !started.current) {
            started.current = true;
            const startTime = performance.now();
            const step = (now: number) => {
              const elapsed = now - startTime;
              const progress = Math.min(elapsed / duration, 1);
              const eased = 1 - Math.pow(1 - progress, 3);
              setCount(Math.floor(eased * target));
              if (progress < 1) requestAnimationFrame(step);
            };
            requestAnimationFrame(step);
            observer.disconnect();
          }
        }
      },
      { threshold: 0.1, rootMargin: "0px 0px -50px 0px" }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [target, duration, startOnView]);

  return { count, ref };
}

/* ───────── Section Divider ───────── */
function SectionDivider() {
  return (
    <div className="flex items-center justify-center py-0">
      <div className="h-px w-full max-w-7xl mx-auto bg-gradient-to-r from-transparent via-border to-transparent px-4 sm:px-6 lg:px-8" />
    </div>
  );
}

/* ───────── B. Live Demo Section ───────── */
function LiveDemoSection({ onCta }: { onCta: () => void }) {
  const [activeStep, setActiveStep] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveStep((prev) => (prev + 1) % 3);
    }, 3000);
    return () => clearInterval(timer);
  }, []);

  const demoSteps = [
    { label: "Upload", icon: Upload, desc: "Drag & drop your contract" },
    { label: "AI Analysis", icon: Brain, desc: "AI extracts clauses & risks" },
    { label: "Review & Act", icon: TrendingUp, desc: "Get insights & take action" },
  ];

  return (
    <section className="py-20 lg:py-28 relative overflow-hidden">
      <div className="absolute top-0 right-0 h-80 w-80 rounded-full bg-primary/5 blur-3xl" />
      <div className="absolute bottom-0 left-0 h-80 w-80 rounded-full bg-accent/5 blur-3xl" />

      <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 relative">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center max-w-2xl mx-auto mb-12"
        >
          <Badge variant="secondary" className="mb-4 gap-2">
            <Eye className="h-3.5 w-3.5 text-primary" />
            Live Demo
          </Badge>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight">
            See it in <span className="text-gradient-animated">action</span>
          </h2>
          <p className="mt-4 text-lg text-muted-foreground">
            Watch how LexAI transforms contract review from hours to minutes.
          </p>
        </motion.div>

        {/* Step indicators */}
        <div className="flex items-center justify-center gap-0 mb-10 max-w-lg mx-auto">
          {demoSteps.map((step, i) => (
            <div key={step.label} className="flex items-center">
              <div className="flex flex-col items-center">
                <div
                  className={`relative flex h-12 w-12 items-center justify-center rounded-full transition-all duration-500 ${
                    i <= activeStep
                      ? "gradient-bg text-white shadow-lg shadow-primary/25"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  <step.icon className="h-5 w-5" />
                  {/* Pulsing dot for active step */}
                  {i === activeStep && (
                    <div className="absolute inset-0 rounded-full animate-ping opacity-20 gradient-bg" />
                  )}
                </div>
                <span
                  className={`mt-2 text-xs font-medium transition-colors ${
                    i <= activeStep ? "text-foreground" : "text-muted-foreground"
                  }`}
                >
                  {step.label}
                </span>
                <span className="text-[10px] text-muted-foreground/70 mt-0.5">
                  {step.desc}
                </span>
              </div>
              {i < demoSteps.length - 1 && (
                <div className="flex-1 mx-3 mt-[-28px]">
                  <div className="h-[2px] bg-muted rounded-full overflow-hidden relative w-20 sm:w-28">
                    <motion.div
                      className="absolute inset-y-0 left-0 gradient-bg rounded-full"
                      initial={{ width: "0%" }}
                      animate={{
                        width: i < activeStep ? "100%" : i === activeStep ? "50%" : "0%",
                      }}
                      transition={{ duration: 1.5, ease: "easeInOut" }}
                    />
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Dashboard mockup */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="relative"
        >
          <div className="glass-card rounded-3xl p-6 lg:p-8 shadow-2xl max-w-4xl mx-auto">
            {/* Browser chrome */}
            <div className="flex items-center justify-between mb-6 pb-4 border-b border-border/30">
              <div className="flex items-center gap-2">
                <div className="h-3 w-3 rounded-full bg-red-400" />
                <div className="h-3 w-3 rounded-full bg-amber-400" />
                <div className="h-3 w-3 rounded-full bg-emerald-400" />
              </div>
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-muted/50 text-xs text-muted-foreground">
                <Monitor className="h-3 w-3" />
                lexai.app/dashboard
              </div>
              <Badge variant="secondary" className="text-xs">
                <ShieldCheck className="h-3 w-3 mr-1" />
                Secure
              </Badge>
            </div>

            {/* Step content */}
            <AnimatePresence mode="wait">
              {activeStep === 0 && (
                <motion.div
                  key="upload"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ duration: 0.4 }}
                >
                  <div className="border-2 border-dashed border-primary/30 rounded-2xl p-8 text-center bg-primary/5">
                    <Upload className="h-10 w-10 text-primary/60 mx-auto mb-3" />
                    <h3 className="font-semibold mb-1">Upload your contract</h3>
                    <p className="text-sm text-muted-foreground">Drag & drop PDF, DOCX or TXT files</p>
                    <div className="flex items-center justify-center gap-3 mt-4">
                      {["NDA_Agreement.pdf", "Service_Contract.docx", "Lease.pdf"].map((name, i) => (
                        <motion.div
                          key={name}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: 0.3 + i * 0.15 }}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-card border border-border/60 text-xs"
                        >
                          <FileText className="h-3 w-3 text-primary" />
                          {name}
                        </motion.div>
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}
              {activeStep === 1 && (
                <motion.div
                  key="analysis"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ duration: 0.4 }}
                  className="space-y-3"
                >
                  <div className="flex items-center gap-3 p-4 rounded-xl bg-muted/50">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl gradient-bg shrink-0">
                      <Brain className="h-5 w-5 text-white" />
                    </div>
                    <div className="flex-1">
                      <div className="text-sm font-semibold mb-1">AI Clause Explanation</div>
                      <div className="text-xs text-muted-foreground">&ldquo;This indemnification clause means one party agrees to compensate the other for certain damages or losses.&rdquo;</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 p-4 rounded-xl bg-red-500/10 border border-red-500/20">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-500 shrink-0">
                      <FileWarning className="h-5 w-5 text-white" />
                    </div>
                    <div className="flex-1">
                      <div className="text-sm font-semibold mb-1 text-red-600 dark:text-red-400">High Risk: Unlimited Liability</div>
                      <div className="text-xs text-muted-foreground">Consider adding a liability cap to protect your interests.</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500 shrink-0">
                      <CheckCircle2 className="h-5 w-5 text-white" />
                    </div>
                    <div className="flex-1">
                      <div className="text-sm font-semibold mb-1 text-emerald-600 dark:text-emerald-400">12 Clauses Explained</div>
                      <div className="text-xs text-muted-foreground">3 risks found · Risk score: Medium</div>
                    </div>
                  </div>
                </motion.div>
              )}
              {activeStep === 2 && (
                <motion.div
                  key="review"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ duration: 0.4 }}
                >
                  <div className="grid grid-cols-3 gap-3 mb-4">
                    {[
                      { label: "Clauses", value: "12", color: "text-primary" },
                      { label: "Risks", value: "3", color: "text-red-500" },
                      { label: "Score", value: "Medium", color: "text-amber-500" },
                    ].map((item) => (
                      <div key={item.label} className="text-center p-3 rounded-xl bg-muted/50">
                        <div className={`text-lg font-bold ${item.color}`}>{item.value}</div>
                        <div className="text-[10px] text-muted-foreground">{item.label}</div>
                      </div>
                    ))}
                  </div>
                  <div className="flex items-center gap-3 p-4 rounded-xl bg-primary/5 border border-primary/20">
                    <MessageSquare className="h-5 w-5 text-primary shrink-0" />
                    <div>
                      <div className="text-xs font-semibold mb-0.5">AI Chat</div>
                      <div className="text-xs text-muted-foreground">&ldquo;What are the payment terms in this contract?&rdquo;</div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>

        {/* CTA */}
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ delay: 0.5 }}
          className="mt-10 text-center"
        >
          <Button
            size="lg"
            onClick={onCta}
            className="gradient-bg text-white hover:opacity-90 shadow-lg h-12 px-8 text-base group"
          >
            Try it Free
            <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
          </Button>
        </motion.div>
      </div>
    </section>
  );
}

export function LandingPage() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { theme, setTheme } = useTheme();
  const mounted = useMounted();
  const setView = useAppStore((s) => s.setView);
  const setAuthMode = useAppStore((s) => s.setAuthMode);

  const lawyersCount = useCountUp(12, 2500);
  const contractsCount = useCountUp(50, 2800);
  const accuracyCount = useCountUp(98, 2000);
  const timeCount = useCountUp(3, 1500);

  const startAuth = (mode: "login" | "signup") => {
    setAuthMode(mode);
    setView("auth");
  };

  return (
    <div className="min-h-screen flex flex-col bg-background scroll-smooth">
      {/* Navbar */}
      <header className="sticky top-0 z-50 w-full border-b border-border/40 glass-strong">
        <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl gradient-bg shadow-lg">
                <Scale className="h-5 w-5 text-white" />
              </div>
              <span className="text-xl font-bold tracking-tight">
                Lex<span className="text-primary">AI</span>
              </span>
            </div>

            <nav className="hidden md:flex items-center gap-1">
              {navLinks.map((link) => (
                <a
                  key={link.label}
                  href={link.href}
                  className="px-3 py-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors rounded-lg hover:bg-accent/50"
                >
                  {link.label}
                </a>
              ))}
            </nav>

            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                className="rounded-lg"
              >
                {mounted && theme === "dark" ? (
                  <Sun className="h-4 w-4" />
                ) : (
                  <Moon className="h-4 w-4" />
                )}
              </Button>
              <Button
                variant="ghost"
                onClick={() => startAuth("login")}
                className="hidden sm:inline-flex"
              >
                Log in
              </Button>
              <Button
                onClick={() => startAuth("signup")}
                className="hidden sm:inline-flex gradient-bg text-white hover:opacity-90 shadow-md"
              >
                Get Started
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="md:hidden"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              >
                {mobileMenuOpen ? (
                  <X className="h-5 w-5" />
                ) : (
                  <Menu className="h-5 w-5" />
                )}
              </Button>
            </div>
          </div>
        </div>

        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="md:hidden overflow-hidden border-t border-border/40 glass-strong"
            >
              <div className="px-4 py-4 space-y-1">
                {navLinks.map((link) => (
                  <a
                    key={link.label}
                    href={link.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="block px-3 py-2 text-sm font-medium rounded-lg hover:bg-accent/50"
                  >
                    {link.label}
                  </a>
                ))}
                <div className="pt-2 flex flex-col gap-2">
                  <Button
                    variant="outline"
                    onClick={() => startAuth("login")}
                    className="w-full"
                  >
                    Log in
                  </Button>
                  <Button
                    onClick={() => startAuth("signup")}
                    className="w-full gradient-bg text-white"
                  >
                    Get Started
                  </Button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <main className="flex-1">
        {/* ═══════════ Hero Section ═══════════ */}
        <section className="relative overflow-hidden mesh-bg">
          {/* Dot pattern overlay */}
          <div className="absolute inset-0 dot-pattern opacity-[0.35]" />

          {/* Animated organic blobs */}
          <div className="absolute top-10 left-10 h-72 w-72 rounded-full bg-primary/15 blur-3xl animate-blob" />
          <div className="absolute top-40 right-20 h-96 w-96 rounded-full bg-accent/10 blur-3xl animate-blob" style={{ animationDelay: "2s" }} />
          <div className="absolute bottom-0 left-1/3 h-80 w-80 rounded-full bg-primary/10 blur-3xl animate-blob" style={{ animationDelay: "4s" }} />

          {/* Floating decorative law icons */}
          <motion.div
            animate={{ y: [0, -15, 0], rotate: [0, 5, 0] }}
            transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
            className="absolute top-32 left-[8%] hidden lg:block"
          >
            <div className="glass rounded-2xl p-3 shadow-lg">
              <Gavel className="h-6 w-6 text-primary/60" />
            </div>
          </motion.div>
          <motion.div
            animate={{ y: [0, 12, 0], rotate: [0, -5, 0] }}
            transition={{ duration: 7, repeat: Infinity, ease: "easeInOut", delay: 1 }}
            className="absolute top-48 right-[8%] hidden lg:block"
          >
            <div className="glass rounded-2xl p-3 shadow-lg">
              <BookOpen className="h-6 w-6 text-accent/60" />
            </div>
          </motion.div>
          <motion.div
            animate={{ y: [0, -10, 0], rotate: [0, 8, 0] }}
            transition={{ duration: 5, repeat: Infinity, ease: "easeInOut", delay: 2 }}
            className="absolute bottom-32 left-[12%] hidden lg:block"
          >
            <div className="glass rounded-2xl p-3 shadow-lg">
              <Scale className="h-6 w-6 text-primary/50" />
            </div>
          </motion.div>
          <motion.div
            animate={{ y: [0, 14, 0], rotate: [0, -8, 0] }}
            transition={{ duration: 8, repeat: Infinity, ease: "easeInOut", delay: 0.5 }}
            className="absolute bottom-48 right-[15%] hidden lg:block"
          >
            <div className="glass rounded-2xl p-3 shadow-lg">
              <ShieldCheck className="h-6 w-6 text-emerald-500/50" />
            </div>
          </motion.div>
          <motion.div
            animate={{ y: [0, -8, 0] }}
            transition={{ duration: 5, repeat: Infinity, ease: "easeInOut", delay: 3 }}
            className="absolute top-72 left-[22%] hidden xl:block"
          >
            <div className="glass rounded-xl p-2 shadow-md">
              <FileText className="h-4 w-4 text-amber-500/50" />
            </div>
          </motion.div>

          <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-20 lg:py-32 relative">
            <div className="grid lg:grid-cols-2 gap-12 items-center">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6 }}
                className="text-center lg:text-left"
              >
                <Badge
                  variant="secondary"
                  className="mb-6 px-4 py-1.5 text-sm font-medium gap-2 animate-scale-in"
                >
                  <Sparkles className="h-3.5 w-3.5 text-primary" />
                  Powered by Advanced Legal AI
                  <span className="dot-pulse ml-1" />
                </Badge>

                <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-balance">
                  AI Legal Assistant for{" "}
                  <span className="text-gradient-animated">Smarter Contract Review</span>
                </h1>

                <p className="mt-6 text-lg text-muted-foreground max-w-xl mx-auto lg:mx-0 text-balance">
                  Upload contracts, understand legal language, detect risks,
                  compare agreements, search previous cases and chat with your
                  legal documents using AI.
                </p>

                <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center lg:justify-start">
                  <Button
                    size="lg"
                    onClick={() => startAuth("signup")}
                    className="gradient-bg text-white hover:opacity-90 shadow-lg h-12 px-8 text-base group"
                  >
                    Get Started
                    <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </Button>
                  <Button
                    size="lg"
                    variant="outline"
                    className="h-12 px-8 text-base glass"
                  >
                    <Play className="mr-2 h-4 w-4" />
                    Watch Demo
                  </Button>
                </div>

                <div className="mt-8 flex items-center gap-6 justify-center lg:justify-start text-sm text-muted-foreground flex-wrap">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                    No credit card
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                    Free forever plan
                  </div>
                  <div className="flex items-center gap-2">
                    <Lock className="h-4 w-4 text-emerald-500" />
                    Bank-grade security
                  </div>
                </div>

                {/* Social proof counter */}
                <motion.div
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, delay: 0.8 }}
                  className="mt-8 flex items-center gap-3 justify-center lg:justify-start"
                >
                  <div className="flex -space-x-2">
                    {["P", "R", "A", "V", "M"].map((initial, idx) => (
                      <div
                        key={idx}
                        className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-background gradient-bg text-white text-xs font-semibold"
                      >
                        {initial}
                      </div>
                    ))}
                  </div>
                  <div className="text-sm">
                    <span className="font-semibold text-foreground">Trusted by 12,000+</span>{" "}
                    <span className="text-muted-foreground">lawyers worldwide</span>
                  </div>
                </motion.div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.6, delay: 0.2 }}
                className="relative"
              >
                <HeroIllustration />
              </motion.div>
            </div>
          </div>
        </section>

        {/* ═══════════ D. Enhanced Stats / Trusted by ═══════════ */}
        <section className="border-y border-border/40 bg-muted/30 relative overflow-hidden">
          <div className="absolute inset-0 dot-pattern opacity-[0.15]" />
          <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 relative">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
              {[
                { value: contractsCount, suffix: "K+", label: "Contracts Analyzed", ref: contractsCount.ref, trend: "up" as const, change: "+12%" },
                { value: lawyersCount, suffix: "K+", label: "Active Lawyers", ref: lawyersCount.ref, trend: "up" as const, change: "+8%" },
                { value: accuracyCount, suffix: "%", label: "Risk Detection Accuracy", ref: accuracyCount.ref, trend: "up" as const, change: "+2%" },
                { value: timeCount, suffix: "hr", label: "Average Time Saved", ref: timeCount.ref, trend: "up" as const, change: "+15%" },
              ].map((stat, i) => (
                <motion.div
                  key={stat.label}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.1 }}
                  ref={stat.ref}
                  className="relative"
                >
                  <div className="stat-glow inline-block">
                    <div className="text-3xl md:text-4xl font-bold text-gradient-animated">
                      {stat.value.count}{stat.suffix}
                    </div>
                  </div>
                  <div className="mt-1 flex items-center justify-center gap-1.5">
                    <span className="text-sm text-muted-foreground">
                      {stat.label}
                    </span>
                    <span className={`flex items-center text-[11px] font-medium ${stat.trend === "up" ? "text-emerald-500" : "text-red-500"}`}>
                      {stat.trend === "up" ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                      {stat.change}
                    </span>
                  </div>
                </motion.div>
              ))}
            </div>
            {/* "Updated live" badge */}
            <div className="flex justify-center mt-6">
              <Badge variant="secondary" className="gap-1.5 text-[11px]">
                <span className="dot-pulse" />
                Updated live
              </Badge>
            </div>
          </div>
        </section>

        {/* ═══════════ A. Trust Logos Bar ═══════════ */}
        <section className="border-b border-border/40 bg-muted/20">
          <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
            <p className="text-center text-xs font-medium text-muted-foreground/60 uppercase tracking-wider mb-5">
              Trusted by leading law firms
            </p>
            <div className="flex items-center gap-8 justify-center overflow-x-auto scrollbar-thin pb-1">
              {trustLogos.map((name, i) => (
                <motion.div
                  key={name}
                  initial={{ opacity: 0 }}
                  whileInView={{ opacity: 1 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.1 }}
                  className="shrink-0 text-lg font-semibold text-muted-foreground/30 hover:text-muted-foreground/60 transition-colors duration-300 cursor-default tracking-tight"
                >
                  {name}
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        <SectionDivider />

        {/* ═══════════ Features ═══════════ */}
        <section id="features" className="py-20 lg:py-28 relative overflow-hidden">
          {/* Subtle background decoration */}
          <div className="absolute top-0 right-0 h-64 w-64 rounded-full bg-primary/5 blur-3xl" />
          <div className="absolute bottom-0 left-0 h-64 w-64 rounded-full bg-accent/5 blur-3xl" />

          <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 relative">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="text-center max-w-2xl mx-auto mb-16"
            >
              <Badge variant="secondary" className="mb-4 gap-2">
                <Zap className="h-3.5 w-3.5 text-primary" />
                Features
              </Badge>
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight">
                Everything you need to review contracts
              </h2>
              <p className="mt-4 text-lg text-muted-foreground">
                Powerful AI tools that help you understand, analyze, and manage
                legal documents with confidence.
              </p>
            </motion.div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {features.map((feature, i) => (
                <motion.div
                  key={feature.title}
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-50px" }}
                  transition={{ delay: i * 0.08, duration: 0.5 }}
                  className="group relative p-6 rounded-2xl border border-border/60 bg-card card-hover card-glow"
                >
                  <div
                    className={`absolute inset-0 rounded-2xl bg-gradient-to-br ${feature.color} opacity-0 group-hover:opacity-100 transition-opacity duration-300`}
                  />
                  <div className="relative">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl gradient-bg text-white shadow-lg mb-4 group-hover:animate-pulse">
                      <feature.icon className="h-6 w-6" />
                    </div>
                    <h3 className="text-lg font-semibold mb-2">
                      {feature.title}
                    </h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {feature.desc}
                    </p>
                  </div>
                </motion.div>
              ))}
            </div>

            {/* See all features button */}
            <motion.div
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: true }}
              transition={{ delay: 0.5 }}
              className="mt-12 text-center"
            >
              <Button
                variant="outline"
                size="lg"
                className="group glass"
                onClick={() => startAuth("signup")}
              >
                See all features
                <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Button>
            </motion.div>
          </div>
        </section>

        <SectionDivider />

        {/* ═══════════ B. Live Demo Section ═══════════ */}
        <LiveDemoSection onCta={() => startAuth("signup")} />

        <SectionDivider />

        {/* ═══════════ How it Works ═══════════ */}
        <section id="how" className="py-20 lg:py-28 bg-muted/30 relative overflow-hidden">
          <div className="absolute inset-0 dot-pattern opacity-[0.12]" />
          <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 relative">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="text-center max-w-2xl mx-auto mb-16"
            >
              <Badge variant="secondary" className="mb-4 gap-2">
                <Clock className="h-3.5 w-3.5 text-primary" />
                How it Works
              </Badge>
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight">
                From upload to insight in 3 steps
              </h2>
              <p className="mt-4 text-lg text-muted-foreground">
                No legal expertise required. LexAI handles the heavy lifting.
              </p>
            </motion.div>

            <div className="grid md:grid-cols-3 gap-8 relative">
              {/* Connecting line - desktop */}
              <div className="hidden md:block absolute top-16 left-[16%] right-[16%] h-[2px]">
                <div className="h-full w-full bg-gradient-to-r from-primary/30 via-accent/30 to-primary/30 relative">
                  <motion.div
                    initial={{ scaleX: 0 }}
                    whileInView={{ scaleX: 1 }}
                    viewport={{ once: true }}
                    transition={{ duration: 1.2, delay: 0.3 }}
                    className="absolute inset-0 bg-gradient-to-r from-primary/60 via-accent/60 to-primary/60 origin-left"
                  />
                </div>
              </div>

              {/* Connecting dots on the line */}
              <div className="hidden md:block absolute top-[60px] left-[16%]">
                <div className="h-3 w-3 rounded-full bg-primary shadow-lg shadow-primary/30" />
              </div>
              <div className="hidden md:block absolute top-[60px] left-1/2 -translate-x-1/2">
                <div className="h-3 w-3 rounded-full bg-accent shadow-lg shadow-accent/30" />
              </div>
              <div className="hidden md:block absolute top-[60px] right-[16%]">
                <div className="h-3 w-3 rounded-full bg-primary shadow-lg shadow-primary/30" />
              </div>

              {steps.map((step, i) => (
                <motion.div
                  key={step.step}
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.2, duration: 0.5 }}
                  className="relative text-center"
                >
                  <div className="relative inline-flex">
                    <div className="flex h-24 w-24 items-center justify-center rounded-2xl gradient-bg text-white shadow-xl mx-auto mb-6 animate-pulse-glow">
                      <step.icon className="h-10 w-10" />
                    </div>
                    {/* Gradient step number */}
                    <div className="absolute -top-3 -right-3 flex h-10 w-10 items-center justify-center rounded-full gradient-bg text-white text-sm font-bold shadow-lg border-2 border-background">
                      {step.step}
                    </div>
                  </div>
                  <h3 className="text-xl font-semibold mb-2">{step.title}</h3>
                  <p className="text-sm text-muted-foreground max-w-xs mx-auto leading-relaxed">
                    {step.desc}
                  </p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        <SectionDivider />

        {/* ═══════════ Industries ═══════════ */}
        <section id="industries" className="py-20 lg:py-28 relative overflow-hidden">
          <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="text-center max-w-2xl mx-auto mb-16"
            >
              <Badge variant="secondary" className="mb-4 gap-2">
                <Building2 className="h-3.5 w-3.5 text-primary" />
                Industries
              </Badge>
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight">
                Built for every legal team
              </h2>
              <p className="mt-4 text-lg text-muted-foreground">
                From solo practitioners to enterprise legal departments.
              </p>
            </motion.div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {industries.map((industry, i) => (
                <motion.div
                  key={industry.name}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.05 }}
                  className="flex items-center gap-4 p-5 rounded-xl border border-border/60 bg-card card-hover"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-secondary shrink-0">
                    <industry.icon className="h-6 w-6 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-semibold">{industry.name}</h3>
                    <p className="text-sm text-muted-foreground">
                      {industry.desc}
                    </p>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        <SectionDivider />

        {/* ═══════════ Pricing ═══════════ */}
        <section id="pricing" className="py-20 lg:py-28 bg-muted/30 relative overflow-hidden">
          <div className="absolute inset-0 dot-pattern opacity-[0.1]" />
          <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 relative">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="text-center max-w-2xl mx-auto mb-16"
            >
              <Badge variant="secondary" className="mb-4 gap-2">
                <Star className="h-3.5 w-3.5 text-primary" />
                Pricing
              </Badge>
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight">
                Simple, transparent pricing
              </h2>
              <p className="mt-4 text-lg text-muted-foreground">
                Start free. Upgrade when you need more power.
              </p>
            </motion.div>

            <div className="grid md:grid-cols-3 gap-6 max-w-5xl mx-auto">
              {plans.map((plan, i) => (
                <motion.div
                  key={plan.name}
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.12, duration: 0.5 }}
                  className={`relative p-6 rounded-2xl bg-card card-hover ${
                    plan.highlighted
                      ? "gradient-border scale-[1.03] md:scale-105"
                      : "border border-border/60"
                  }`}
                >
                  {plan.highlighted && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 z-10">
                      <Badge className="gradient-bg text-white px-4 py-1 badge-pulse">
                        Most Popular
                      </Badge>
                    </div>
                  )}
                  <h3 className="text-xl font-semibold">{plan.name}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {plan.desc}
                  </p>
                  <div className="mt-4 flex items-baseline gap-1">
                    <span className="text-4xl font-bold">{plan.price}</span>
                    <span className="text-muted-foreground">{plan.period}</span>
                  </div>
                  <Button
                    className={`mt-6 w-full ${
                      plan.highlighted
                        ? "gradient-bg text-white"
                        : ""
                    }`}
                    variant={plan.highlighted ? "default" : "outline"}
                    onClick={() => startAuth("signup")}
                  >
                    {plan.cta}
                  </Button>
                  <ul className="mt-6 space-y-3">
                    {plan.features.map((feature) => (
                      <li
                        key={feature}
                        className="flex items-start gap-2 text-sm"
                      >
                        <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        <SectionDivider />

        {/* ═══════════ Testimonials ═══════════ */}
        <section className="py-20 lg:py-28 relative overflow-hidden">
          <div className="absolute top-0 left-1/4 h-64 w-64 rounded-full bg-primary/5 blur-3xl" />

          <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 relative">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="text-center max-w-2xl mx-auto mb-16"
            >
              <Badge variant="secondary" className="mb-4 gap-2">
                <Quote className="h-3.5 w-3.5 text-primary" />
                Testimonials
              </Badge>
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight">
                Loved by legal professionals
              </h2>
              <p className="mt-4 text-lg text-muted-foreground">
                Join thousands of lawyers who review contracts smarter with
                LexAI.
              </p>
            </motion.div>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {testimonials.map((testimonial, i) => (
                <motion.div
                  key={testimonial.name}
                  initial={{ opacity: 0, y: 25 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-40px" }}
                  transition={{ delay: i * 0.08, duration: 0.5 }}
                  className="p-6 rounded-2xl border border-border/60 bg-card/80 backdrop-blur-sm card-hover card-glow relative"
                >
                  {/* Quote decoration */}
                  <div className="absolute top-4 right-4 text-primary/10">
                    <Quote className="h-10 w-10" />
                  </div>

                  {/* Star rating */}
                  <div className="flex gap-1 mb-4">
                    {Array.from({ length: testimonial.rating }).map((_, idx) => (
                      <Star
                        key={idx}
                        className="h-4 w-4 fill-amber-400 text-amber-400"
                      />
                    ))}
                  </div>

                  <p className="text-sm leading-relaxed mb-4 relative z-10">
                    &ldquo;{testimonial.content}&rdquo;
                  </p>

                  <div className="flex items-center gap-3 pt-4 border-t border-border/40">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full gradient-bg text-white text-sm font-semibold shadow-md">
                      {testimonial.name.charAt(0)}
                    </div>
                    <div>
                      <div className="text-sm font-semibold">
                        {testimonial.name}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {testimonial.role}
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        <SectionDivider />

        {/* ═══════════ FAQ ═══════════ */}
        <section id="faq" className="py-20 lg:py-28 bg-muted/30 relative overflow-hidden">
          <div className="container mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 relative">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="text-center mb-16"
            >
              <Badge variant="secondary" className="mb-4 gap-2">
                <ChevronDown className="h-3.5 w-3.5 text-primary" />
                FAQ
              </Badge>
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight">
                Frequently asked questions
              </h2>
            </motion.div>

            <Accordion type="single" collapsible className="space-y-3">
              {faqs.map((faq, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 10 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.05 }}
                  className="rounded-xl border border-border/60 bg-card overflow-hidden card-hover"
                >
                  <AccordionItem
                    value={`item-${i}`}
                    className="border-0"
                  >
                    <AccordionTrigger className="px-6 py-4 hover:no-underline text-left font-medium hover:bg-muted/50 transition-colors">
                      <span className="flex items-center gap-3">
                        <CircleDot className="h-4 w-4 text-primary/60 shrink-0" />
                        {faq.q}
                      </span>
                    </AccordionTrigger>
                    <AccordionContent className="px-6 pb-4 text-muted-foreground leading-relaxed">
                      <div className="pl-7 border-l-2 border-primary/20 ml-0.5">
                        {faq.a}
                      </div>
                    </AccordionContent>
                  </AccordionItem>
                </motion.div>
              ))}
            </Accordion>
          </div>
        </section>

        <SectionDivider />

        {/* ═══════════ CTA ═══════════ */}
        <section className="py-20 lg:py-28 relative overflow-hidden">
          <div className="container mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              className="relative overflow-hidden rounded-3xl gradient-bg p-12 lg:p-16 text-center text-white"
            >
              {/* Animated gradient background */}
              <div className="absolute inset-0 animate-gradient" style={{ backgroundSize: "200% 200%" }} />
              <div className="absolute inset-0 grid-pattern opacity-10" />

              {/* Floating decorative elements inside CTA */}
              <motion.div
                animate={{ y: [0, -12, 0], rotate: [0, 8, 0] }}
                transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
                className="absolute top-8 left-8 hidden sm:block"
              >
                <div className="rounded-xl bg-white/10 p-2.5 backdrop-blur-sm">
                  <Scale className="h-5 w-5 text-white/60" />
                </div>
              </motion.div>
              <motion.div
                animate={{ y: [0, 10, 0], rotate: [0, -8, 0] }}
                transition={{ duration: 6, repeat: Infinity, ease: "easeInOut", delay: 1 }}
                className="absolute bottom-8 right-8 hidden sm:block"
              >
                <div className="rounded-xl bg-white/10 p-2.5 backdrop-blur-sm">
                  <Gavel className="h-5 w-5 text-white/60" />
                </div>
              </motion.div>
              <motion.div
                animate={{ y: [0, -8, 0] }}
                transition={{ duration: 4, repeat: Infinity, ease: "easeInOut", delay: 2 }}
                className="absolute top-12 right-20 hidden md:block"
              >
                <div className="rounded-lg bg-white/10 p-2 backdrop-blur-sm">
                  <ShieldCheck className="h-4 w-4 text-white/50" />
                </div>
              </motion.div>
              <motion.div
                animate={{ y: [0, 8, 0] }}
                transition={{ duration: 7, repeat: Infinity, ease: "easeInOut", delay: 0.5 }}
                className="absolute bottom-12 left-20 hidden md:block"
              >
                <div className="rounded-lg bg-white/10 p-2 backdrop-blur-sm">
                  <Sparkles className="h-4 w-4 text-white/50" />
                </div>
              </motion.div>

              <div className="relative">
                <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight">
                  Start reviewing contracts smarter today
                </h2>
                <p className="mt-4 text-lg text-white/90 max-w-xl mx-auto">
                  Join thousands of legal professionals who trust LexAI to
                  review contracts faster and more accurately.
                </p>
                <Button
                  size="lg"
                  onClick={() => startAuth("signup")}
                  className="mt-8 bg-white text-primary hover:bg-white/90 h-12 px-8 text-base shadow-xl group"
                >
                  Get Started Free
                  <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
                </Button>
                <p className="mt-4 text-sm text-white/60">
                  No credit card required · Free forever plan · Cancel anytime
                </p>
              </div>
            </motion.div>
          </div>
        </section>

        {/* ═══════════ C. Security & Compliance Badges ═══════════ */}
        <section className="border-t border-border/40 bg-muted/20">
          <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
            <p className="text-center text-xs font-medium text-muted-foreground/60 uppercase tracking-wider mb-5">
              Security & Compliance
            </p>
            <div className="flex items-center gap-4 justify-center flex-wrap">
              {securityBadges.map((badge, i) => (
                <motion.div
                  key={badge.label}
                  initial={{ opacity: 0, y: 10 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.1 }}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-border/40 bg-card/60 backdrop-blur-sm hover:border-primary/30 hover:bg-primary/5 transition-all duration-300 cursor-default"
                >
                  <badge.icon className="h-4 w-4 text-primary/70" />
                  <span className="text-sm font-medium text-muted-foreground">{badge.label}</span>
                </motion.div>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-border/40 bg-card">
        <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-8">
            <div className="col-span-2">
              <div className="flex items-center gap-2 mb-4">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl gradient-bg shadow-lg">
                  <Scale className="h-5 w-5 text-white" />
                </div>
                <span className="text-xl font-bold">
                  Lex<span className="text-primary">AI</span>
                </span>
              </div>
              <p className="text-sm text-muted-foreground max-w-xs">
                AI-powered legal document analysis, contract review, and risk
                detection for modern legal teams.
              </p>
              <div className="flex gap-3 mt-4">
                <Button variant="ghost" size="icon" className="rounded-lg">
                  <Globe className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="icon" className="rounded-lg">
                  <Bell className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="icon" className="rounded-lg">
                  <ShieldCheck className="h-4 w-4" />
                </Button>
              </div>
            </div>
            {[
              {
                title: "Product",
                links: ["Features", "Pricing", "How it Works", "Industries"],
              },
              {
                title: "Company",
                links: ["About", "Blog", "Careers", "Contact"],
              },
              {
                title: "Legal",
                links: ["Privacy", "Terms", "Security", "Compliance"],
              },
            ].map((section) => (
              <div key={section.title}>
                <h4 className="font-semibold text-sm mb-3">
                  {section.title}
                </h4>
                <ul className="space-y-2">
                  {section.links.map((link) => (
                    <li key={link}>
                      <a
                        href="#"
                        className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                      >
                        {link}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <div className="mt-12 pt-8 border-t border-border/40 flex flex-col sm:flex-row justify-between items-center gap-4">
            <p className="text-sm text-muted-foreground">
              © 2024 LexAI. All rights reserved.
            </p>
            <p className="text-xs text-muted-foreground">
              Not a substitute for professional legal advice.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}

function HeroIllustration() {
  return (
    <div className="relative">
      {/* Main glass card - Dashboard preview mockup */}
      <div className="relative glass-card rounded-3xl p-6 shadow-2xl">
        {/* Browser chrome */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="h-3 w-3 rounded-full bg-red-400" />
            <div className="h-3 w-3 rounded-full bg-amber-400" />
            <div className="h-3 w-3 rounded-full bg-emerald-400" />
          </div>
          <div className="flex items-center gap-2 px-3 py-1 rounded-lg bg-muted/50 text-xs text-muted-foreground">
            <Monitor className="h-3 w-3" />
            lexai.app/dashboard
          </div>
          <Badge variant="secondary" className="text-xs">
            <FileText className="h-3 w-3 mr-1" />
            NDA_Agreement.pdf
          </Badge>
        </div>

        {/* Mini dashboard header */}
        <div className="flex items-center justify-between mb-4 pb-3 border-b border-border/30">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg gradient-bg">
              <FileText className="h-3.5 w-3.5 text-white" />
            </div>
            <div>
              <div className="text-xs font-semibold">Contract Analysis</div>
              <div className="text-[10px] text-muted-foreground">NDA_Agreement.pdf</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge className="text-[10px] px-2 py-0.5 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20">
              <CheckCircle2 className="h-2.5 w-2.5 mr-0.5" />
              Complete
            </Badge>
            <Badge variant="outline" className="text-[10px] px-2 py-0.5">
              <Activity className="h-2.5 w-2.5 mr-0.5" />
              Score: Medium
            </Badge>
          </div>
        </div>

        {/* Document preview */}
        <div className="space-y-3">
          <div className="flex items-start gap-3 p-3 rounded-xl bg-muted/50">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg gradient-bg shrink-0">
              <Brain className="h-4 w-4 text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-xs font-semibold mb-1">
                AI Clause Explanation
              </div>
              <div className="text-xs text-muted-foreground">
                &ldquo;This means if one party causes damages, they are
                responsible for paying for them.&rdquo;
              </div>
            </div>
          </div>

          <div className="flex items-start gap-3 p-3 rounded-xl bg-red-500/10 border border-red-500/20">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-500 shrink-0">
              <FileWarning className="h-4 w-4 text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-xs font-semibold mb-1 text-red-600 dark:text-red-400">
                Risk Detected: High Severity
              </div>
              <div className="text-xs text-muted-foreground">
                Unlimited liability clause found. Consider adding a liability
                cap.
              </div>
            </div>
          </div>

          <div className="flex items-start gap-3 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500 shrink-0">
              <CheckCircle2 className="h-4 w-4 text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-xs font-semibold mb-1 text-emerald-600 dark:text-emerald-400">
                Analysis Complete
              </div>
              <div className="text-xs text-muted-foreground">
                12 clauses explained · 3 risks found · Risk score: Medium
              </div>
            </div>
          </div>
        </div>

        {/* Mini stats bar */}
        <div className="mt-4 pt-3 border-t border-border/30 grid grid-cols-3 gap-2">
          <div className="text-center p-2 rounded-lg bg-muted/30">
            <div className="text-xs font-bold text-primary">12</div>
            <div className="text-[9px] text-muted-foreground">Clauses</div>
          </div>
          <div className="text-center p-2 rounded-lg bg-muted/30">
            <div className="text-xs font-bold text-red-500">3</div>
            <div className="text-[9px] text-muted-foreground">Risks</div>
          </div>
          <div className="text-center p-2 rounded-lg bg-muted/30">
            <div className="text-xs font-bold text-emerald-500">Medium</div>
            <div className="text-[9px] text-muted-foreground">Score</div>
          </div>
        </div>
      </div>

      {/* Floating badges - enhanced with more variety */}
      <motion.div
        animate={{ y: [0, -10, 0] }}
        transition={{ duration: 3, repeat: Infinity }}
        className="absolute -top-4 -right-4 glass-card rounded-2xl p-3 shadow-xl"
      >
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-emerald-500" />
          <div>
            <div className="text-xs font-semibold">Secure</div>
            <div className="text-[10px] text-muted-foreground">Encrypted</div>
          </div>
        </div>
      </motion.div>

      <motion.div
        animate={{ y: [0, 10, 0] }}
        transition={{ duration: 3, repeat: Infinity, delay: 1 }}
        className="absolute -bottom-4 -left-4 glass-card rounded-2xl p-3 shadow-xl"
      >
        <div className="flex items-center gap-2">
          <Zap className="h-5 w-5 text-amber-500" />
          <div>
            <div className="text-xs font-semibold">AI Powered</div>
            <div className="text-[10px] text-muted-foreground">Instant</div>
          </div>
        </div>
      </motion.div>

      <motion.div
        animate={{ y: [0, -8, 0], x: [0, 5, 0] }}
        transition={{ duration: 4, repeat: Infinity, delay: 1.5 }}
        className="absolute top-1/2 -right-6 glass-card rounded-xl p-2.5 shadow-lg hidden sm:block"
      >
        <div className="flex items-center gap-1.5">
          <Database className="h-4 w-4 text-primary" />
          <div className="text-[10px] font-semibold">50K+</div>
        </div>
      </motion.div>

      <motion.div
        animate={{ y: [0, 8, 0], x: [0, -5, 0] }}
        transition={{ duration: 4.5, repeat: Infinity, delay: 0.5 }}
        className="absolute top-1/4 -left-6 glass-card rounded-xl p-2.5 shadow-lg hidden sm:block"
      >
        <div className="flex items-center gap-1.5">
          <Heart className="h-4 w-4 text-red-400" />
          <div className="text-[10px] font-semibold">98%</div>
        </div>
      </motion.div>

      {/* New: Live AI Chat preview floating widget */}
      <motion.div
        animate={{ y: [0, -6, 0], x: [0, 3, 0] }}
        transition={{ duration: 5, repeat: Infinity, delay: 2 }}
        className="absolute -bottom-16 right-8 glass-card rounded-2xl p-3 shadow-xl hidden lg:block max-w-[200px]"
      >
        <div className="flex items-start gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg gradient-bg shrink-0">
            <Sparkles className="h-3.5 w-3.5 text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-[10px] font-semibold mb-0.5 flex items-center gap-1">
              AI Assistant
              <span className="dot-pulse" />
            </div>
            <div className="text-[10px] text-muted-foreground leading-tight">
              &ldquo;I found 3 risks in your contract...&rdquo;
            </div>
          </div>
        </div>
      </motion.div>

      {/* New: Productivity badge floating */}
      <motion.div
        animate={{ y: [0, -7, 0], rotate: [0, 2, 0] }}
        transition={{ duration: 4.5, repeat: Infinity, delay: 1.2 }}
        className="absolute top-12 -left-8 glass-card rounded-xl px-3 py-2 shadow-lg hidden xl:block"
      >
        <div className="flex items-center gap-2">
          <div className="flex h-6 w-6 items-center justify-center rounded-md bg-gradient-to-br from-emerald-500 to-green-500 text-white">
            <TrendingUp className="h-3 w-3" />
          </div>
          <div>
            <div className="text-[10px] font-bold">+24%</div>
            <div className="text-[9px] text-muted-foreground">Productivity</div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
