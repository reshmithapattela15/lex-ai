"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Sparkles,
  ArrowRight,
  ArrowLeft,
  Check,
  Scale,
  Briefcase,
  Building,
  Home,
  Gavel,
  Receipt,
  Shield,
  Users,
  FileText,
  Bell,
  Globe,
  PartyPopper,
  Rocket,
  Target,
  CheckCircle2,
  Upload,
  SkipForward,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import { useAppStore } from "@/lib/store";

// ---------- Types ----------
type StepId =
  | "welcome"
  | "profile"
  | "practice_areas"
  | "preferences"
  | "documents"
  | "complete";

interface StepMeta {
  id: StepId;
  label: string;
  description: string;
  icon: typeof Sparkles;
}

interface OnboardingData {
  profile: {
    name: string;
    role: string;
    firm: string;
  };
  practiceAreas: string[];
  preferences: {
    language: string;
    notifications: string;
    riskThreshold: string;
    summaryType: string;
  };
  sampleDocuments: string[];
}

interface PracticeArea {
  id: string;
  label: string;
  icon: typeof Scale;
  description: string;
}

interface SampleDoc {
  id: string;
  label: string;
  description: string;
  type: string;
}

// ---------- Static Data ----------
const STEPS: StepMeta[] = [
  {
    id: "welcome",
    label: "Welcome",
    description: "Get started with LexAI",
    icon: Sparkles,
  },
  {
    id: "profile",
    label: "Profile",
    description: "Tell us about yourself",
    icon: Users,
  },
  {
    id: "practice_areas",
    label: "Practice Areas",
    description: "Choose your focus areas",
    icon: Briefcase,
  },
  {
    id: "preferences",
    label: "Preferences",
    description: "Customize your experience",
    icon: Target,
  },
  {
    id: "documents",
    label: "Sample Documents",
    description: "Upload or skip for later",
    icon: FileText,
  },
  {
    id: "complete",
    label: "Complete",
    description: "You're all set!",
    icon: CheckCircle2,
  },
];

const ROLE_OPTIONS = [
  { value: "attorney", label: "Attorney" },
  { value: "paralegal", label: "Paralegal" },
  { value: "counsel", label: "Legal Counsel" },
  { value: "student", label: "Law Student" },
  { value: "other", label: "Other" },
];

const PRACTICE_AREAS: PracticeArea[] = [
  {
    id: "corporate",
    label: "Corporate Law",
    icon: Building,
    description: "M&A, governance, corporate transactions",
  },
  {
    id: "employment",
    label: "Employment Law",
    icon: Users,
    description: "Workplace, contracts, labor disputes",
  },
  {
    id: "ip",
    label: "Intellectual Property",
    icon: Shield,
    description: "Patents, trademarks, copyrights",
  },
  {
    id: "real_estate",
    label: "Real Estate",
    icon: Home,
    description: "Property transactions, leasing, zoning",
  },
  {
    id: "litigation",
    label: "Litigation",
    icon: Gavel,
    description: "Civil disputes, trials, appeals",
  },
  {
    id: "tax",
    label: "Tax Law",
    icon: Receipt,
    description: "Tax planning, disputes, compliance",
  },
  {
    id: "criminal",
    label: "Criminal Law",
    icon: Scale,
    description: "Defense, prosecution, procedure",
  },
  {
    id: "family",
    label: "Family Law",
    icon: Users,
    description: "Divorce, custody, adoption",
  },
];

const LANGUAGE_OPTIONS = [
  { value: "en", label: "English" },
  { value: "es", label: "Spanish" },
  { value: "fr", label: "French" },
  { value: "de", label: "German" },
  { value: "zh", label: "Chinese" },
  { value: "ja", label: "Japanese" },
];

const NOTIFICATION_OPTIONS = [
  { value: "realtime", label: "Real-time", description: "Get notified instantly" },
  { value: "daily", label: "Daily", description: "Daily digest of activity" },
  { value: "digest", label: "Weekly Digest", description: "Summary every Monday" },
  { value: "off", label: "Off", description: "No notifications" },
];

const RISK_OPTIONS = [
  { value: "strict", label: "Strict", description: "Flag any potential risk" },
  { value: "balanced", label: "Balanced", description: "Recommended for most users" },
  { value: "lenient", label: "Lenient", description: "Only high-severity risks" },
];

const SUMMARY_OPTIONS = [
  { value: "executive", label: "Executive", description: "Concise 1-2 paragraph summary" },
  { value: "detailed", label: "Detailed", description: "Multi-section with all clauses" },
  { value: "keypoints", label: "Key Points", description: "Bullet-point highlights only" },
];

const SAMPLE_DOCS: SampleDoc[] = [
  {
    id: "nda",
    label: "Non-Disclosure Agreement",
    description: "Mutual NDA between two parties",
    type: "Contract",
  },
  {
    id: "employment",
    label: "Employment Contract",
    description: "Standard employment agreement",
    type: "Agreement",
  },
  {
    id: "service",
    label: "Service Agreement",
    description: "Professional services contract",
    type: "Agreement",
  },
];

const FEATURE_CARDS = [
  {
    icon: FileText,
    title: "AI Contract Review",
    description: "Instantly analyze clauses, terms, and obligations",
  },
  {
    icon: Shield,
    title: "Risk Detection",
    description: "Surface hidden risks before you sign",
  },
  {
    icon: Sparkles,
    title: "Legal AI Chat",
    description: "Get answers to legal questions 24/7",
  },
];

const CONFETTI_COLORS = [
  "oklch(0.55 0.1 52)",
  "oklch(0.7 0.13 155)",
  "oklch(0.68 0.14 70)",
  "oklch(0.6 0.12 35)",
  "oklch(0.75 0.1 90)",
  "oklch(0.65 0.16 30)",
];

const CONFETTI_COUNT = 40;

// ---------- Helper: build confetti pieces (memoized per render-cycle of completion) ----------
function buildConfettiPieces() {
  return Array.from({ length: CONFETTI_COUNT }).map((_, i) => ({
    id: i,
    x: Math.random() * 100, // percent across container
    y: -10 - Math.random() * 30, // start above viewport
    rotation: Math.random() * 360,
    color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
    size: 6 + Math.random() * 8,
    delay: Math.random() * 0.6,
    duration: 2 + Math.random() * 2,
    drift: (Math.random() - 0.5) * 60,
  }));
}

// ---------- Main Component ----------
export function OnboardingView() {
  const setView = useAppStore((s) => s.setView);

  const [currentStepIdx, setCurrentStepIdx] = useState(0);
  const [data, setData] = useState<OnboardingData>({
    profile: { name: "", role: "", firm: "" },
    practiceAreas: [],
    preferences: {
      language: "en",
      notifications: "realtime",
      riskThreshold: "balanced",
      summaryType: "executive",
    },
    sampleDocuments: [],
  });
  const [uploadedFiles, setUploadedFiles] = useState<string[]>([]);
  const [serverCompleted, setServerCompleted] = useState(false);

  const currentStep = STEPS[currentStepIdx];
  const completedStepIds: StepId[] = useMemo(
    () => STEPS.slice(0, currentStepIdx).map((s) => s.id),
    [currentStepIdx]
  );

  // Mock save on step transition (fire-and-forget, non-blocking)
  const persistStep = useCallback(
    (stepId: StepId, stepData?: Partial<OnboardingData>) => {
      // Avoid awaiting — this is best-effort
      fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ step: stepId, data: stepData ?? data }),
      }).catch(() => {
        // intentionally swallow errors — fire and forget
      });
    },
    [data]
  );

  // Load existing onboarding status on mount (to potentially resume)
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/onboarding");
        if (!res.ok) return;
        const json = await res.json();
        if (cancelled) return;
        setServerCompleted(Boolean(json.completed));
        // If onboarding already finished, jump to the final step so users
        // can revisit without redoing everything. Otherwise resume at the
        // first incomplete step.
        if (json.completed) {
          setCurrentStepIdx(STEPS.length - 1);
        } else if (
          typeof json.currentStep === "number" &&
          json.currentStep > 0 &&
          json.currentStep < STEPS.length
        ) {
          setCurrentStepIdx(json.currentStep);
        }
      } catch {
        // ignore
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // ---------- Navigation ----------
  const goToStep = useCallback(
    (idx: number) => {
      if (idx < 0 || idx >= STEPS.length) return;
      // Persist the step we are LEAVING (if known) before moving.
      if (currentStepIdx >= 0 && currentStepIdx < STEPS.length) {
        const leavingStep = STEPS[currentStepIdx].id;
        if (leavingStep !== "complete") {
          persistStep(leavingStep);
        }
      }
      setCurrentStepIdx(idx);
    },
    [currentStepIdx, persistStep]
  );

  const handleNext = useCallback(() => {
    const nextIdx = currentStepIdx + 1;
    if (nextIdx >= STEPS.length) {
      // Already at last step — finish
      return;
    }
    // If moving INTO the "complete" step, persist final completion marker.
    if (STEPS[nextIdx].id === "complete") {
      persistStep("complete");
      setServerCompleted(true);
    }
    goToStep(nextIdx);
  }, [currentStepIdx, goToStep, persistStep]);

  const handleBack = useCallback(() => {
    if (currentStepIdx === 0) return;
    goToStep(currentStepIdx - 1);
  }, [currentStepIdx, goToStep]);

  const handleSkip = useCallback(() => {
    // Skipping advances without persisting the current step (fire-and-forget still ok)
    const nextIdx = Math.min(currentStepIdx + 1, STEPS.length - 1);
    if (STEPS[nextIdx].id === "complete") {
      persistStep("complete");
      setServerCompleted(true);
    }
    setCurrentStepIdx(nextIdx);
  }, [currentStepIdx, persistStep]);

  const handleFinish = useCallback(() => {
    setView("dashboard");
  }, [setView]);

  // ---------- Data mutators ----------
  const updateProfile = (key: keyof OnboardingData["profile"], value: string) =>
    setData((prev) => ({ ...prev, profile: { ...prev.profile, [key]: value } }));

  const togglePracticeArea = (id: string) =>
    setData((prev) => ({
      ...prev,
      practiceAreas: prev.practiceAreas.includes(id)
        ? prev.practiceAreas.filter((p) => p !== id)
        : [...prev.practiceAreas, id],
    }));

  const updatePreference = (
    key: keyof OnboardingData["preferences"],
    value: string
  ) =>
    setData((prev) => ({
      ...prev,
      preferences: { ...prev.preferences, [key]: value },
    }));

  const toggleSampleDoc = (id: string) =>
    setData((prev) => ({
      ...prev,
      sampleDocuments: prev.sampleDocuments.includes(id)
        ? prev.sampleDocuments.filter((d) => d !== id)
        : [...prev.sampleDocuments, id],
    }));

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    const names = Array.from(files).map((f) => f.name);
    setUploadedFiles((prev) => [...prev, ...names]);
    toast.success(`Added ${names.length} sample document${names.length > 1 ? "s" : ""}`);
  };

  // ---------- Validation per step ----------
  const canProceed = useMemo(() => {
    switch (currentStep.id) {
      case "welcome":
        return true;
      case "profile":
        return data.profile.name.trim().length > 0 && data.profile.role.length > 0;
      case "practice_areas":
        return data.practiceAreas.length >= 3;
      case "preferences":
        return (
          data.preferences.language.length > 0 &&
          data.preferences.notifications.length > 0 &&
          data.preferences.riskThreshold.length > 0 &&
          data.preferences.summaryType.length > 0
        );
      case "documents":
        return true; // optional
      case "complete":
        return true;
      default:
        return true;
    }
  }, [currentStep, data]);

  // ---------- Progress ----------
  const progressPct = Math.round(
    ((currentStepIdx + 1) / STEPS.length) * 100
  );

  const direction = 1; // forward by default; AnimatePresence handles exits

  // ---------- Render ----------
  return (
    <div className="min-h-[calc(100vh-4rem)] mesh-bg relative overflow-hidden">
      {/* Decorative blobs */}
      <div className="pointer-events-none absolute -top-24 -left-24 h-72 w-72 rounded-full bg-accent/20 blur-3xl animate-blob" />
      <div className="pointer-events-none absolute -bottom-32 -right-24 h-96 w-96 rounded-full bg-primary/10 blur-3xl animate-blob" />

      <div className="relative mx-auto max-w-6xl px-4 py-6 lg:py-10">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl gradient-bg shadow-lg animate-pulse-glow">
              <Rocket className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-gradient-animated sm:text-3xl">
                Getting Started
              </h1>
              <p className="text-sm text-muted-foreground">
                Set up your LexAI workspace in just a few minutes
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="secondary" className="glass-card px-3 py-1 text-xs">
              Step {currentStepIdx + 1} of {STEPS.length}
            </Badge>
            {serverCompleted && (
              <Badge className="gradient-bg text-white px-3 py-1 text-xs">
                <Check className="mr-1 h-3 w-3" /> Completed
              </Badge>
            )}
          </div>
        </motion.div>

        {/* Animated Progress bar */}
        <motion.div
          initial={{ opacity: 0, scaleX: 0.95 }}
          animate={{ opacity: 1, scaleX: 1 }}
          transition={{ duration: 0.4 }}
          className="mb-6"
        >
          <div className="mb-2 flex items-center justify-between text-xs text-muted-foreground">
            <span>
              {currentStep.label} — {currentStep.description}
            </span>
            <span className="font-mono">{progressPct}%</span>
          </div>
          <Progress value={progressPct} className="h-2" />
        </motion.div>

        {/* Two-column layout: stepper + content */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[260px_1fr]">
          {/* Stepper sidebar */}
          <Card className="glass-card h-fit p-4 lg:sticky lg:top-6">
            <CardHeader className="px-0 pt-0">
              <CardTitle className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                Setup Steps
              </CardTitle>
            </CardHeader>
            <CardContent className="px-0 pb-0">
              <ol className="space-y-1">
                {STEPS.map((step, idx) => {
                  const isActive = idx === currentStepIdx;
                  const isComplete = completedStepIds.includes(step.id);
                  const isLast = idx === STEPS.length - 1;
                  return (
                    <li key={step.id} className="relative">
                      {!isLast && (
                        <div
                          className={`absolute left-[15px] top-7 h-[calc(100%-4px)] w-0.5 ${
                            isComplete ? "gradient-bg" : "bg-border"
                          }`}
                        />
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          // Allow navigation back to any previous (completed) step
                          if (idx < currentStepIdx) {
                            goToStep(idx);
                          } else if (idx === currentStepIdx) {
                            // no-op
                          } else {
                            // Forward navigation allowed only if current step is valid
                            if (canProceed) goToStep(idx);
                          }
                        }}
                        className={`group relative flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition-all ${
                          isActive
                            ? "bg-accent/30"
                            : "hover:bg-accent/20"
                        }`}
                        aria-current={isActive ? "step" : undefined}
                      >
                        <motion.div
                          initial={false}
                          animate={{
                            scale: isActive ? 1.05 : 1,
                          }}
                          transition={{ duration: 0.2 }}
                          className={`relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 text-xs font-semibold ${
                            isComplete
                              ? "gradient-bg border-transparent text-white shadow-md"
                              : isActive
                              ? "border-primary bg-background text-primary"
                              : "border-border bg-background text-muted-foreground"
                          }`}
                        >
                          {isComplete ? (
                            <Check className="h-4 w-4" />
                          ) : (
                            <span>{idx + 1}</span>
                          )}
                          {isActive && (
                            <motion.span
                              layoutId="stepActiveRing"
                              className="absolute inset-0 rounded-full ring-2 ring-primary/30"
                            />
                          )}
                        </motion.div>
                        <div className="min-w-0 flex-1">
                          <p
                            className={`truncate text-sm font-medium ${
                              isActive ? "text-foreground" : "text-muted-foreground"
                            }`}
                          >
                            {step.label}
                          </p>
                          <p className="truncate text-xs text-muted-foreground/80">
                            {step.description}
                          </p>
                        </div>
                        <step.icon className="h-4 w-4 shrink-0 text-muted-foreground/70" />
                      </button>
                    </li>
                  );
                })}
              </ol>
            </CardContent>
          </Card>

          {/* Content area */}
          <div className="relative min-h-[420px]">
            <AnimatePresence mode="wait" custom={direction}>
              <motion.div
                key={currentStep.id}
                custom={direction}
                initial={{ opacity: 0, x: 40 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -40 }}
                transition={{ duration: 0.3, ease: "easeInOut" }}
              >
                <Card className="glass-card card-hover card-glow min-h-[420px]">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-xl">
                      <currentStep.icon className="h-5 w-5 text-primary" />
                      {currentStep.label}
                    </CardTitle>
                    <CardDescription>{currentStep.description}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    {currentStep.id === "welcome" && (
                      <WelcomeStep />
                    )}
                    {currentStep.id === "profile" && (
                      <ProfileStep
                        profile={data.profile}
                        updateProfile={updateProfile}
                      />
                    )}
                    {currentStep.id === "practice_areas" && (
                      <PracticeAreasStep
                        selected={data.practiceAreas}
                        onToggle={togglePracticeArea}
                      />
                    )}
                    {currentStep.id === "preferences" && (
                      <PreferencesStep
                        preferences={data.preferences}
                        updatePreference={updatePreference}
                      />
                    )}
                    {currentStep.id === "documents" && (
                      <DocumentsStep
                        uploadedFiles={uploadedFiles}
                        sampleDocuments={data.sampleDocuments}
                        onUpload={handleFileUpload}
                        onToggleSample={toggleSampleDoc}
                      />
                    )}
                    {currentStep.id === "complete" && (
                      <CompleteStep data={data} onFinish={handleFinish} />
                    )}
                  </CardContent>
                </Card>

                {/* Navigation footer */}
                {currentStep.id !== "complete" && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 }}
                    className="mt-4 flex flex-col-reverse items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <Button
                      variant="ghost"
                      onClick={handleBack}
                      disabled={currentStepIdx === 0}
                      className="gap-2"
                    >
                      <ArrowLeft className="h-4 w-4" /> Back
                    </Button>
                    <div className="flex flex-col items-stretch gap-2 sm:flex-row sm:items-center">
                      {(currentStep.id === "documents" ||
                        currentStep.id === "practice_areas" ||
                        currentStep.id === "preferences") && (
                        <Button
                          variant="ghost"
                          onClick={handleSkip}
                          className="gap-1 text-muted-foreground"
                        >
                          <SkipForward className="h-4 w-4" /> Skip for now
                        </Button>
                      )}
                      <Button
                        onClick={handleNext}
                        disabled={!canProceed}
                        className="gradient-bg gap-2 text-white shadow-lg transition-all hover:shadow-xl disabled:opacity-50"
                      >
                        {currentStepIdx === STEPS.length - 2 ? "Finish Setup" : "Continue"}
                        <ArrowRight className="h-4 w-4" />
                      </Button>
                    </div>
                  </motion.div>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
}

// ---------- Step Components ----------

function WelcomeStep() {
  return (
    <div className="space-y-6">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="rounded-2xl gradient-bg p-6 text-white shadow-lg"
      >
        <div className="mb-3 flex items-center gap-2">
          <Sparkles className="h-5 w-5" />
          <Badge className="bg-white/20 text-white">5 minutes</Badge>
        </div>
        <h3 className="text-2xl font-bold tracking-tight">
          Welcome to LexAI — your AI legal workspace
        </h3>
        <p className="mt-2 max-w-2xl text-sm text-white/90">
          LexAI helps you review contracts, detect risk, draft legal notices, and
          get instant legal answers with AI. This quick setup will personalize your
          workspace so you can hit the ground running.
        </p>
      </motion.div>

      <div>
        <h4 className="mb-3 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
          What you&apos;ll get
        </h4>
        <div className="grid gap-4 sm:grid-cols-3">
          {FEATURE_CARDS.map((feature, idx) => (
            <motion.div
              key={feature.title}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 + idx * 0.08 }}
              whileHover={{ y: -4 }}
            >
              <Card className="glass-card card-hover h-full p-4">
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg gradient-bg shadow">
                  <feature.icon className="h-5 w-5 text-white" />
                </div>
                <h5 className="text-sm font-semibold">{feature.title}</h5>
                <p className="mt-1 text-xs text-muted-foreground">
                  {feature.description}
                </p>
              </Card>
            </motion.div>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-dashed border-border bg-accent/20 p-4">
        <div className="flex items-start gap-3">
          <Target className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
          <div>
            <p className="text-sm font-medium">Quick setup, big payoff</p>
            <p className="mt-1 text-xs text-muted-foreground">
              You can change any of these settings later in your Profile or
              Settings page. Click <strong>Continue</strong> to begin.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function ProfileStep({
  profile,
  updateProfile,
}: {
  profile: OnboardingData["profile"];
  updateProfile: (key: keyof OnboardingData["profile"], value: string) => void;
}) {
  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="onb-name">Full name</Label>
          <Input
            id="onb-name"
            value={profile.name}
            onChange={(e) => updateProfile("name", e.target.value)}
            placeholder="Jane Doe"
            className="glass-input"
            autoComplete="name"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="onb-firm">Law firm / Organization</Label>
          <Input
            id="onb-firm"
            value={profile.firm}
            onChange={(e) => updateProfile("firm", e.target.value)}
            placeholder="Doe & Partners LLP"
            className="glass-input"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label>Role</Label>
        <RadioGroup
          value={profile.role}
          onValueChange={(v) => updateProfile("role", v)}
          className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3"
        >
          {ROLE_OPTIONS.map((role) => (
            <Label
              key={role.value}
              htmlFor={`role-${role.value}`}
              className={`flex cursor-pointer items-center gap-2 rounded-lg border p-3 text-sm transition-all ${
                profile.role === role.value
                  ? "border-primary bg-accent/30 ring-1 ring-primary"
                  : "border-border hover:border-primary/40 hover:bg-accent/10"
              }`}
            >
              <RadioGroupItem id={`role-${role.value}`} value={role.value} />
              <span className="font-medium">{role.label}</span>
            </Label>
          ))}
        </RadioGroup>
      </div>

      {/* Lightweight practice-area chips (mirrors the dedicated next step) */}
      <div className="space-y-2">
        <Label>Quick practice area picks (optional — refine in the next step)</Label>
        <div className="flex flex-wrap gap-2">
          {PRACTICE_AREAS.slice(0, 6).map((area) => (
            <Badge
              key={area.id}
              variant="outline"
              className="cursor-default px-3 py-1 text-xs"
            >
              {area.label}
            </Badge>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">
          You&apos;ll select your primary areas on the next screen.
        </p>
      </div>
    </div>
  );
}

function PracticeAreasStep({
  selected,
  onToggle,
}: {
  selected: string[];
  onToggle: (id: string) => void;
}) {
  const count = selected.length;
  const meetsMin = count >= 3;
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h4 className="text-sm font-semibold">Choose at least 3 areas</h4>
          <p className="text-xs text-muted-foreground">
            We&apos;ll tailor templates, dictionary terms, and AI suggestions to
            your practice.
          </p>
        </div>
        <Badge
          className={meetsMin ? "gradient-bg text-white" : "bg-muted text-muted-foreground"}
        >
          {count}/3+ selected
        </Badge>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {PRACTICE_AREAS.map((area, idx) => {
          const isSel = selected.includes(area.id);
          return (
            <motion.button
              key={area.id}
              type="button"
              onClick={() => onToggle(area.id)}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.04 }}
              whileHover={{ y: -4 }}
              whileTap={{ scale: 0.98 }}
              className={`group relative flex h-full flex-col items-start gap-2 rounded-xl border p-4 text-left transition-all ${
                isSel
                  ? "border-primary bg-accent/30 ring-2 ring-primary/40"
                  : "border-border hover:border-primary/40 hover:bg-accent/10"
              }`}
              aria-pressed={isSel}
            >
              <div className="flex w-full items-center justify-between">
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-lg ${
                    isSel ? "gradient-bg shadow" : "bg-muted"
                  }`}
                >
                  <area.icon
                    className={`h-5 w-5 ${isSel ? "text-white" : "text-muted-foreground"}`}
                  />
                </div>
                <span
                  className={`flex h-5 w-5 items-center justify-center rounded-full border ${
                    isSel
                      ? "gradient-bg border-transparent text-white"
                      : "border-border text-transparent"
                  }`}
                >
                  <Check className="h-3 w-3" />
                </span>
              </div>
              <div className="mt-1">
                <p className="text-sm font-semibold">{area.label}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {area.description}
                </p>
              </div>
            </motion.button>
          );
        })}
      </div>

      {meetsMin && (
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-2 rounded-lg bg-emerald-500/10 px-3 py-2 text-sm text-emerald-700 dark:text-emerald-400"
        >
          <CheckCircle2 className="h-4 w-4" />
          <span>Great — {count} practice area{count > 1 ? "s" : ""} selected.</span>
        </motion.div>
      )}
    </div>
  );
}

function PreferencesStep({
  preferences,
  updatePreference,
}: {
  preferences: OnboardingData["preferences"];
  updatePreference: (
    key: keyof OnboardingData["preferences"],
    value: string
  ) => void;
}) {
  return (
    <div className="space-y-6">
      {/* Default language */}
      <div className="space-y-2">
        <Label className="flex items-center gap-2">
          <Globe className="h-4 w-4 text-primary" />
          Default document language
        </Label>
        <Select
          value={preferences.language}
          onValueChange={(v) => updatePreference("language", v)}
        >
          <SelectTrigger className="glass-input w-full sm:w-72">
            <SelectValue placeholder="Select language" />
          </SelectTrigger>
          <SelectContent>
            {LANGUAGE_OPTIONS.map((lang) => (
              <SelectItem key={lang.value} value={lang.value}>
                {lang.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Notification frequency */}
      <div className="space-y-2">
        <Label className="flex items-center gap-2">
          <Bell className="h-4 w-4 text-primary" />
          Notification frequency
        </Label>
        <RadioGroup
          value={preferences.notifications}
          onValueChange={(v) => updatePreference("notifications", v)}
          className="grid gap-2 sm:grid-cols-2"
        >
          {NOTIFICATION_OPTIONS.map((opt) => (
            <Label
              key={opt.value}
              htmlFor={`notif-${opt.value}`}
              className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-all ${
                preferences.notifications === opt.value
                  ? "border-primary bg-accent/30 ring-1 ring-primary"
                  : "border-border hover:border-primary/40 hover:bg-accent/10"
              }`}
            >
              <RadioGroupItem
                id={`notif-${opt.value}`}
                value={opt.value}
                className="mt-0.5"
              />
              <div>
                <p className="text-sm font-medium">{opt.label}</p>
                <p className="text-xs text-muted-foreground">{opt.description}</p>
              </div>
            </Label>
          ))}
        </RadioGroup>
      </div>

      {/* Risk threshold */}
      <div className="space-y-2">
        <Label className="flex items-center gap-2">
          <Shield className="h-4 w-4 text-primary" />
          Risk threshold
        </Label>
        <RadioGroup
          value={preferences.riskThreshold}
          onValueChange={(v) => updatePreference("riskThreshold", v)}
          className="grid gap-2 sm:grid-cols-3"
        >
          {RISK_OPTIONS.map((opt) => (
            <Label
              key={opt.value}
              htmlFor={`risk-${opt.value}`}
              className={`flex cursor-pointer flex-col gap-1 rounded-lg border p-3 transition-all ${
                preferences.riskThreshold === opt.value
                  ? "border-primary bg-accent/30 ring-1 ring-primary"
                  : "border-border hover:border-primary/40 hover:bg-accent/10"
              }`}
            >
              <div className="flex items-center gap-2">
                <RadioGroupItem id={`risk-${opt.value}`} value={opt.value} />
                <span className="text-sm font-medium">{opt.label}</span>
              </div>
              <p className="pl-6 text-xs text-muted-foreground">{opt.description}</p>
            </Label>
          ))}
        </RadioGroup>
      </div>

      {/* Summary type */}
      <div className="space-y-2">
        <Label className="flex items-center gap-2">
          <FileText className="h-4 w-4 text-primary" />
          Preferred summary type
        </Label>
        <RadioGroup
          value={preferences.summaryType}
          onValueChange={(v) => updatePreference("summaryType", v)}
          className="grid gap-2 sm:grid-cols-3"
        >
          {SUMMARY_OPTIONS.map((opt) => (
            <Label
              key={opt.value}
              htmlFor={`sum-${opt.value}`}
              className={`flex cursor-pointer flex-col gap-1 rounded-lg border p-3 transition-all ${
                preferences.summaryType === opt.value
                  ? "border-primary bg-accent/30 ring-1 ring-primary"
                  : "border-border hover:border-primary/40 hover:bg-accent/10"
              }`}
            >
              <div className="flex items-center gap-2">
                <RadioGroupItem id={`sum-${opt.value}`} value={opt.value} />
                <span className="text-sm font-medium">{opt.label}</span>
              </div>
              <p className="pl-6 text-xs text-muted-foreground">{opt.description}</p>
            </Label>
          ))}
        </RadioGroup>
      </div>
    </div>
  );
}

function DocumentsStep({
  uploadedFiles,
  sampleDocuments,
  onUpload,
  onToggleSample,
}: {
  uploadedFiles: string[];
  sampleDocuments: string[];
  onUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onToggleSample: (id: string) => void;
}) {
  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-dashed border-border bg-accent/10 p-6 text-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl gradient-bg shadow"
        >
          <Upload className="h-6 w-6 text-white" />
        </motion.div>
        <h4 className="text-sm font-semibold">Upload sample documents</h4>
        <p className="mx-auto mt-1 max-w-md text-xs text-muted-foreground">
          Optional — we&apos;ll use them to calibrate risk detection and AI
          summaries for your contracts. Supported: PDF, DOCX, TXT.
        </p>
        <div className="mt-4 flex flex-col items-center gap-2">
          <label htmlFor="onb-file-upload" className="inline-block">
            <span className="inline-flex cursor-pointer items-center gap-2 rounded-lg gradient-bg px-4 py-2 text-sm font-medium text-white shadow-lg transition-all hover:shadow-xl">
              <Upload className="h-4 w-4" /> Choose files
            </span>
            <input
              id="onb-file-upload"
              type="file"
              multiple
              accept=".pdf,.docx,.txt"
              onChange={onUpload}
              className="sr-only"
            />
          </label>
          <span className="text-xs text-muted-foreground">or pick a sample below</span>
        </div>
        {uploadedFiles.length > 0 && (
          <motion.ul
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mx-auto mt-4 max-w-md space-y-1 text-left"
          >
            {uploadedFiles.map((f, i) => (
              <li
                key={`${f}-${i}`}
                className="flex items-center gap-2 rounded-md bg-background/60 px-2 py-1 text-xs"
              >
                <FileText className="h-3.5 w-3.5 text-primary" />
                <span className="truncate">{f}</span>
              </li>
            ))}
          </motion.ul>
        )}
      </div>

      <div>
        <h4 className="mb-2 text-sm font-semibold">Or add example documents</h4>
        <p className="mb-3 text-xs text-muted-foreground">
          Click a card to add a pre-built sample. You can remove it later.
        </p>
        <div className="grid gap-3 sm:grid-cols-3">
          {SAMPLE_DOCS.map((doc, idx) => {
            const added = sampleDocuments.includes(doc.id);
            return (
              <motion.button
                key={doc.id}
                type="button"
                onClick={() => onToggleSample(doc.id)}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.06 }}
                whileHover={{ y: -4 }}
                whileTap={{ scale: 0.98 }}
                className={`group relative flex h-full flex-col items-start gap-2 rounded-xl border p-4 text-left transition-all ${
                  added
                    ? "border-primary bg-accent/30 ring-1 ring-primary/40"
                    : "border-border hover:border-primary/40 hover:bg-accent/10"
                }`}
              >
                <div className="flex w-full items-center justify-between">
                  <div
                    className={`flex h-9 w-9 items-center justify-center rounded-lg ${
                      added ? "gradient-bg shadow" : "bg-muted"
                    }`}
                  >
                    <FileText
                      className={`h-4 w-4 ${added ? "text-white" : "text-muted-foreground"}`}
                    />
                  </div>
                  <span
                    className={`flex h-5 w-5 items-center justify-center rounded-full border text-xs ${
                      added
                        ? "gradient-bg border-transparent text-white"
                        : "border-border text-transparent"
                    }`}
                  >
                    {added ? <Check className="h-3 w-3" /> : <Plus />}
                  </span>
                </div>
                <p className="text-sm font-semibold">{doc.label}</p>
                <p className="text-xs text-muted-foreground">{doc.description}</p>
                <Badge variant="secondary" className="text-[10px]">
                  {doc.type}
                </Badge>
              </motion.button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// Small inline "+" icon to avoid extra imports
function Plus() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-2.5 w-2.5"
    >
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  );
}

function CompleteStep({
  data,
  onFinish,
}: {
  data: OnboardingData;
  onFinish: () => void;
}) {
  // Build confetti pieces once for this render
  const pieces = useMemo(() => buildConfettiPieces(), []);

  const summaryRows: { label: string; value: string }[] = [
    {
      label: "Name",
      value: data.profile.name || "—",
    },
    {
      label: "Role",
      value:
        ROLE_OPTIONS.find((r) => r.value === data.profile.role)?.label ||
        data.profile.role ||
        "—",
    },
    {
      label: "Organization",
      value: data.profile.firm || "—",
    },
    {
      label: "Practice areas",
      value:
        data.practiceAreas.length > 0
          ? data.practiceAreas
              .map(
                (id) =>
                  PRACTICE_AREAS.find((p) => p.id === id)?.label || id
              )
              .join(", ")
          : "—",
    },
    {
      label: "Default language",
      value:
        LANGUAGE_OPTIONS.find((l) => l.value === data.preferences.language)?.label ||
        data.preferences.language,
    },
    {
      label: "Notifications",
      value:
        NOTIFICATION_OPTIONS.find((n) => n.value === data.preferences.notifications)
          ?.label || data.preferences.notifications,
    },
    {
      label: "Risk threshold",
      value:
        RISK_OPTIONS.find((r) => r.value === data.preferences.riskThreshold)?.label ||
        data.preferences.riskThreshold,
    },
    {
      label: "Summary type",
      value:
        SUMMARY_OPTIONS.find((s) => s.value === data.preferences.summaryType)?.label ||
        data.preferences.summaryType,
    },
  ];

  return (
    <div className="relative overflow-hidden">
      {/* Confetti layer */}
      <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
        {pieces.map((p) => (
          <motion.span
            key={p.id}
            initial={{
              x: `${p.x}%`,
              y: `${p.y}%`,
              rotate: p.rotation,
              opacity: 1,
            }}
            animate={{
              x: `${p.x + p.drift}%`,
              y: "120%",
              rotate: p.rotation + 360,
              opacity: [1, 1, 0.8, 0],
            }}
            transition={{
              duration: p.duration,
              delay: p.delay,
              ease: "easeOut",
              repeat: Infinity,
              repeatDelay: 1,
            }}
            style={{
              position: "absolute",
              width: p.size,
              height: p.size * 0.4,
              backgroundColor: p.color,
              borderRadius: 2,
            }}
          />
        ))}
      </div>

      <div className="relative z-20 space-y-6">
        <motion.div
          initial={{ scale: 0, rotate: -30 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: "spring", stiffness: 200, damping: 15 }}
          className="mx-auto flex h-20 w-20 items-center justify-center rounded-full gradient-bg shadow-xl animate-pulse-glow"
        >
          <PartyPopper className="h-10 w-10 text-white" />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="text-center"
        >
          <h3 className="text-2xl font-bold text-gradient-animated sm:text-3xl">
            You&apos;re all set!
          </h3>
          <p className="mt-2 text-sm text-muted-foreground">
            Your LexAI workspace has been personalized. Here&apos;s a summary of
            what we configured.
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
        >
          <Card className="glass-card p-4">
            <dl className="grid gap-3 sm:grid-cols-2">
              {summaryRows.map((row) => (
                <div
                  key={row.label}
                  className="flex flex-col rounded-lg bg-background/40 p-2.5"
                >
                  <dt className="text-xs uppercase tracking-wider text-muted-foreground">
                    {row.label}
                  </dt>
                  <dd className="mt-0.5 text-sm font-medium">{row.value}</dd>
                </div>
              ))}
            </dl>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35 }}
          className="flex flex-col items-center justify-center gap-3 sm:flex-row"
        >
          <Button
            onClick={onFinish}
            size="lg"
            className="gradient-bg w-full gap-2 text-white shadow-lg transition-all hover:shadow-xl sm:w-auto"
          >
            <Rocket className="h-4 w-4" />
            Go to Dashboard
          </Button>
        </motion.div>

        <p className="text-center text-xs text-muted-foreground">
          You can change any of these settings later from your Profile or Settings
          page.
        </p>
      </div>
    </div>
  );
}
