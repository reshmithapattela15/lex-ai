"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  CreditCard,
  CheckCircle2,
  Crown,
  Loader2,
  Download,
  FileText,
  HardDrive,
  MessageSquare,
  ShieldAlert,
  Sparkles,
  Building2,
  Edit2,
  Save,
  ArrowUpRight,
  ArrowDownRight,
  Receipt,
  Zap,
  Lock,
  TrendingUp,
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
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toast } from "sonner";

// ---------- Types ----------
interface UsageItem {
  used: number;
  limit: number;
  label: string;
  icon: typeof FileText;
}
interface Invoice {
  id: string;
  date: string;
  description: string;
  amount: number;
  status: "paid" | "pending" | "failed";
  invoiceNumber: string;
}
interface PlanInfo {
  id: string;
  name: string;
  price: number;
  description: string;
  features: string[];
  highlighted?: boolean;
  popular?: boolean;
}
interface BillingData {
  currentPlan: string;
  renewalDate: string;
  usage: {
    documents: UsageItem;
    chats: UsageItem;
    riskScans: UsageItem;
    storage: UsageItem;
  };
  paymentMethod: {
    brand: string;
    last4: string;
    expMonth: number;
    expYear: number;
    name: string;
  } | null;
  invoices: Invoice[];
  availablePlans: PlanInfo[];
  billingAddress: {
    name: string;
    company: string;
    line1: string;
    city: string;
    state: string;
    zip: string;
    country: string;
  };
}

// ---------- Helpers ----------
const PLAN_PRICES: Record<string, number> = {
  free: 0,
  pro: 29,
  enterprise: 99,
};

const PLAN_ORDER = ["free", "pro", "enterprise"];

function getUsageColor(percent: number) {
  if (percent > 80) return { bar: "bg-red-500", text: "text-red-600", ring: "ring-red-500/30" };
  if (percent > 50) return { bar: "bg-amber-500", text: "text-amber-600", ring: "ring-amber-500/30" };
  return { bar: "bg-emerald-500", text: "text-emerald-600", ring: "ring-emerald-500/30" };
}

function StatusBadge({ status }: { status: Invoice["status"] }) {
  if (status === "paid") {
    return (
      <Badge className="bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/20">
        Paid
      </Badge>
    );
  }
  if (status === "pending") {
    return (
      <Badge className="bg-amber-500/10 text-amber-600 hover:bg-amber-500/20">
        Pending
      </Badge>
    );
  }
  return (
    <Badge className="bg-red-500/10 text-red-600 hover:bg-red-500/20">
      Failed
    </Badge>
  );
}

// ---------- Component ----------
export function BillingView() {
  const [loading, setLoading] = useState(true);
  const [savingPlan, setSavingPlan] = useState<string | null>(null);
  const [data, setData] = useState<BillingData | null>(null);
  const [editingAddress, setEditingAddress] = useState(false);
  const [savingAddress, setSavingAddress] = useState(false);
  const [address, setAddress] = useState({
    name: "",
    company: "",
    line1: "",
    city: "",
    state: "",
    zip: "",
    country: "",
  });

  useEffect(() => {
    loadBilling();
  }, []);

  const loadBilling = async () => {
    try {
      const res = await fetch("/api/billing");
      const json = await res.json();
      setData(json);
      setAddress(json.billingAddress || address);
    } catch {
      toast.error("Failed to load billing information");
    } finally {
      setLoading(false);
    }
  };

  const handleChangePlan = async (planId: string) => {
    if (planId === data?.currentPlan) return;
    setSavingPlan(planId);
    try {
      const res = await fetch("/api/billing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "change_plan", plan: planId }),
      });
      if (!res.ok) throw new Error("Failed to change plan");
      const json = await res.json();
      setData((prev) => (prev ? { ...prev, currentPlan: json.currentPlan } : prev));
      const isUpgrade = PLAN_ORDER.indexOf(planId) > PLAN_ORDER.indexOf(data?.currentPlan || "free");
      toast.success(
        isUpgrade
          ? `Upgraded to ${planId.charAt(0).toUpperCase() + planId.slice(1)} plan!`
          : `Switched to ${planId.charAt(0).toUpperCase() + planId.slice(1)} plan`
      );
    } catch {
      toast.error("Failed to change plan");
    } finally {
      setSavingPlan(null);
    }
  };

  const handleCancelSubscription = async () => {
    setSavingPlan("cancel");
    try {
      const res = await fetch("/api/billing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "cancel_subscription" }),
      });
      if (!res.ok) throw new Error("Failed to cancel");
      const json = await res.json();
      setData((prev) => (prev ? { ...prev, currentPlan: json.currentPlan } : prev));
      toast.success("Subscription cancelled — downgraded to Free plan");
    } catch {
      toast.error("Failed to cancel subscription");
    } finally {
      setSavingPlan(null);
    }
  };

  const handleUpdatePayment = () => {
    toast.info("Payment update flow would open in a secure modal in production.");
  };

  const handleDownloadInvoice = (invoice: Invoice) => {
    toast.success(`Invoice ${invoice.invoiceNumber} download started`, {
      description: `${invoice.description} — $${invoice.amount.toFixed(2)}`,
    });
  };

  const handleSaveAddress = async () => {
    setSavingAddress(true);
    try {
      // Mock save — just simulate latency
      await new Promise((r) => setTimeout(r, 600));
      setData((prev) => (prev ? { ...prev, billingAddress: address } : prev));
      toast.success("Billing address updated");
      setEditingAddress(false);
    } catch {
      toast.error("Failed to update billing address");
    } finally {
      setSavingAddress(false);
    }
  };

  // ---------- Loading State ----------
  if (loading) {
    return (
      <div className="space-y-6 max-w-5xl mx-auto">
        <div className="space-y-2">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-4 w-80" />
        </div>
        <Skeleton className="h-48 w-full rounded-2xl" />
        <div className="grid sm:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-28 rounded-2xl" />
          ))}
        </div>
        <div className="grid lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-64 rounded-2xl" />
          ))}
        </div>
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex items-center justify-center py-20">
        <p className="text-muted-foreground">No billing data available.</p>
      </div>
    );
  }

  const currentPlanName = data.currentPlan;
  const currentPrice = PLAN_PRICES[currentPlanName] ?? 0;
  const isPaidPlan = currentPlanName !== "free";

  const usageItems = [
    { ...data.usage.documents, label: "Documents Uploaded", icon: FileText },
    { ...data.usage.chats, label: "AI Chat Messages", icon: MessageSquare },
    { ...data.usage.riskScans, label: "Risk Scans", icon: ShieldAlert },
    { ...data.usage.storage, label: "Storage Used (MB)", icon: HardDrive },
  ];

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-8">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <h1 className="text-2xl lg:text-3xl font-bold tracking-tight text-gradient-animated">
          Billing &amp; Subscription
        </h1>
        <p className="text-muted-foreground mt-1">
          Manage your plan, usage, payment methods, and invoices
        </p>
      </motion.div>

      {/* Current Plan Card */}
      <motion.div
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.3 }}
        className={isPaidPlan ? "gradient-border rounded-2xl" : ""}
      >
        <Card className={`overflow-hidden card-hover ${isPaidPlan ? "border-0" : ""}`}>
          <CardHeader className="relative">
            <div className="absolute inset-0 gradient-bg opacity-5" />
            <div className="relative flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
              <div className="space-y-1">
                <CardTitle className="flex items-center gap-2">
                  <span className="capitalize">{currentPlanName}</span>
                  <Badge className="gradient-bg text-white capitalize gap-1">
                    <Crown className="h-3 w-3" />
                    {currentPlanName} Plan
                  </Badge>
                </CardTitle>
                <CardDescription>
                  {isPaidPlan
                    ? "Your subscription is active"
                    : "You are on the free tier — upgrade to unlock more"}
                </CardDescription>
              </div>
              <div className="text-left sm:text-right">
                <div className="text-3xl font-bold gradient-text">
                  ${currentPrice}
                  <span className="text-sm font-normal text-muted-foreground">/mo</span>
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  {isPaidPlan ? (
                    <>
                      Renews on{" "}
                      {new Date(data.renewalDate).toLocaleDateString(undefined, {
                        year: "numeric",
                        month: "long",
                        day: "numeric",
                      })}
                    </>
                  ) : (
                    "Free forever"
                  )}
                </p>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col sm:flex-row gap-3">
              {isPaidPlan ? (
                <>
                  <Button
                    className="gradient-bg text-white shadow-lg shadow-primary/20"
                    onClick={() => handleChangePlan("enterprise")}
                    disabled={savingPlan === "enterprise"}
                  >
                    {savingPlan === "enterprise" ? (
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <ArrowUpRight className="h-4 w-4 mr-2" />
                    )}
                    Upgrade Plan
                  </Button>
                  <Button
                    variant="outline"
                    className="card-hover text-red-600 hover:text-red-700 border-red-500/30"
                    onClick={handleCancelSubscription}
                    disabled={savingPlan === "cancel"}
                  >
                    {savingPlan === "cancel" ? (
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <ArrowDownRight className="h-4 w-4 mr-2" />
                    )}
                    Cancel Subscription
                  </Button>
                </>
              ) : (
                <Button
                  className="gradient-bg text-white shadow-lg shadow-primary/20"
                  onClick={() => handleChangePlan("pro")}
                  disabled={savingPlan === "pro"}
                >
                  {savingPlan === "pro" ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <Sparkles className="h-4 w-4 mr-2" />
                  )}
                  Upgrade Plan
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Usage Statistics */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-primary" />
            Usage Statistics
          </h2>
          <span className="text-xs text-muted-foreground">
            Resets monthly on the 1st
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {usageItems.map((item, i) => {
            const percent = item.limit > 0 ? Math.min(100, (item.used / item.limit) * 100) : 0;
            const colors = getUsageColor(percent);
            const Icon = item.icon;
            return (
              <motion.div
                key={item.label}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.05 }}
              >
                <Card className="card-hover h-full">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <div className={`flex h-9 w-9 items-center justify-center rounded-lg bg-secondary ring-2 ${colors.ring}`}>
                          <Icon className="h-4 w-4 text-primary" />
                        </div>
                        <div>
                          <p className="text-sm font-medium">{item.label}</p>
                          <p className="text-xs text-muted-foreground">
                            {item.used.toLocaleString()} / {item.limit.toLocaleString()}
                          </p>
                        </div>
                      </div>
                      <Badge
                        variant="secondary"
                        className={`${colors.text} bg-transparent`}
                      >
                        {percent.toFixed(0)}%
                      </Badge>
                    </div>
                    <div className="relative h-2 w-full overflow-hidden rounded-full bg-secondary">
                      <motion.div
                        className={`absolute inset-y-0 left-0 ${colors.bar} rounded-full`}
                        initial={{ width: 0 }}
                        whileInView={{ width: `${percent}%` }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.7, ease: "easeOut" }}
                      />
                    </div>
                    {percent > 80 && (
                      <p className="text-xs text-red-600 mt-2 flex items-center gap-1">
                        <ShieldAlert className="h-3 w-3" />
                        Approaching limit — consider upgrading
                      </p>
                    )}
                    {percent > 50 && percent <= 80 && (
                      <p className="text-xs text-amber-600 mt-2 flex items-center gap-1">
                        <Zap className="h-3 w-3" />
                        More than half used
                      </p>
                    )}
                    {percent <= 50 && (
                      <p className="text-xs text-emerald-600 mt-2 flex items-center gap-1">
                        <CheckCircle2 className="h-3 w-3" />
                        Plenty of room left
                      </p>
                    )}
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Available Plans */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <Crown className="h-5 w-5 text-amber-500" />
            Available Plans
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {data.availablePlans.map((plan, i) => {
            const isCurrent = plan.id === currentPlanName;
            const targetIndex = PLAN_ORDER.indexOf(plan.id);
            const currentIndex = PLAN_ORDER.indexOf(currentPlanName);
            const isUpgrade = targetIndex > currentIndex;
            const isDowngrade = targetIndex < currentIndex;
            const isPopular = plan.popular;
            return (
              <motion.div
                key={plan.id}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08 }}
                whileHover={{ y: -4 }}
                className={isPopular ? "gradient-border rounded-2xl" : ""}
              >
                <Card
                  className={`relative overflow-hidden h-full flex flex-col ${
                    isPopular ? "border-0 card-glow" : "card-hover"
                  }`}
                >
                  {isPopular && (
                    <div className="absolute top-0 right-0 gradient-bg text-white text-[10px] font-bold uppercase tracking-wide px-3 py-1 rounded-bl-lg">
                      Most Popular
                    </div>
                  )}
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 capitalize">
                      {plan.name}
                      {isCurrent && (
                        <Badge className="gradient-bg text-white">Current</Badge>
                      )}
                    </CardTitle>
                    <CardDescription>{plan.description}</CardDescription>
                    <div className="mt-2">
                      <span className="text-3xl font-bold gradient-text">
                        ${plan.price}
                      </span>
                      <span className="text-sm text-muted-foreground">/mo</span>
                    </div>
                  </CardHeader>
                  <CardContent className="flex-1 flex flex-col">
                    <ul className="space-y-2 mb-4 flex-1">
                      {plan.features.map((feature) => (
                        <li key={feature} className="flex items-start gap-2 text-sm">
                          <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                          <span>{feature}</span>
                        </li>
                      ))}
                    </ul>
                    {isCurrent ? (
                      <Button variant="outline" className="w-full" disabled>
                        <CheckCircle2 className="h-4 w-4 mr-2" />
                        Current Plan
                      </Button>
                    ) : isUpgrade ? (
                      <Button
                        className="w-full gradient-bg text-white shadow-lg shadow-primary/20"
                        onClick={() => handleChangePlan(plan.id)}
                        disabled={savingPlan === plan.id}
                      >
                        {savingPlan === plan.id ? (
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        ) : (
                          <ArrowUpRight className="h-4 w-4 mr-2" />
                        )}
                        Upgrade
                      </Button>
                    ) : (
                      <Button
                        variant="outline"
                        className="w-full card-hover"
                        onClick={() => handleChangePlan(plan.id)}
                        disabled={savingPlan === plan.id}
                      >
                        {savingPlan === plan.id ? (
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        ) : (
                          <ArrowDownRight className="h-4 w-4 mr-2" />
                        )}
                        Downgrade
                      </Button>
                    )}
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Payment Method + Billing Address */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Payment Method */}
        <motion.div
          initial={{ opacity: 0, x: -10 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
        >
          <Card className="card-hover h-full">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CreditCard className="h-5 w-5 text-primary" />
                Payment Method
              </CardTitle>
              <CardDescription>Default card used for subscription</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {data.paymentMethod ? (
                <div className="flex items-center gap-4 p-4 rounded-xl bg-muted/50 border border-border/50">
                  <div className="flex h-12 w-16 items-center justify-center rounded-lg gradient-bg text-white shadow-md">
                    <CreditCard className="h-6 w-6" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold uppercase">
                        {data.paymentMethod.brand}
                      </span>
                      <Badge variant="secondary" className="text-[10px]">
                        Primary
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground mt-0.5 font-mono">
                      •••• {data.paymentMethod.last4}
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Expires {String(data.paymentMethod.expMonth).padStart(2, "0")}/
                      {data.paymentMethod.expYear}
                    </p>
                  </div>
                  <Lock className="h-4 w-4 text-emerald-500" />
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center text-center p-6 rounded-xl bg-muted/30 border border-dashed border-border/60">
                  <CreditCard className="h-8 w-8 text-muted-foreground/60 mb-2" />
                  <p className="text-sm font-medium">No payment method on file</p>
                  <p className="text-xs text-muted-foreground mt-1 max-w-xs">
                    Add a card to upgrade to a paid plan. We&apos;ll only charge
                    you when you change plans.
                  </p>
                </div>
              )}
              <Button
                variant="outline"
                className="w-full card-hover"
                onClick={handleUpdatePayment}
              >
                <CreditCard className="h-4 w-4 mr-2" />
                {data.paymentMethod ? "Update Payment Method" : "Add Payment Method"}
              </Button>
            </CardContent>
          </Card>
        </motion.div>

        {/* Billing Address */}
        <motion.div
          initial={{ opacity: 0, x: 10 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
        >
          <Card className="card-hover h-full">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Building2 className="h-5 w-5 text-primary" />
                    Billing Address
                  </CardTitle>
                  <CardDescription>Used for invoices and receipts</CardDescription>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => (editingAddress ? handleSaveAddress() : setEditingAddress(true))}
                  disabled={savingAddress}
                  className="card-hover"
                >
                  {savingAddress ? (
                    <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                  ) : editingAddress ? (
                    <Save className="h-4 w-4 mr-1" />
                  ) : (
                    <Edit2 className="h-4 w-4 mr-1" />
                  )}
                  {editingAddress ? "Save" : "Edit"}
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs">Full Name</Label>
                  <Input
                    value={address.name}
                    disabled={!editingAddress}
                    onChange={(e) => setAddress({ ...address, name: e.target.value })}
                    className={`h-9 ${editingAddress ? "glass-input" : "opacity-80"}`}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Company</Label>
                  <Input
                    value={address.company}
                    disabled={!editingAddress}
                    onChange={(e) => setAddress({ ...address, company: e.target.value })}
                    className={`h-9 ${editingAddress ? "glass-input" : "opacity-80"}`}
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Street Address</Label>
                <Input
                  value={address.line1}
                  disabled={!editingAddress}
                  onChange={(e) => setAddress({ ...address, line1: e.target.value })}
                  className={`h-9 ${editingAddress ? "glass-input" : "opacity-80"}`}
                />
              </div>
              <div className="grid sm:grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs">City</Label>
                  <Input
                    value={address.city}
                    disabled={!editingAddress}
                    onChange={(e) => setAddress({ ...address, city: e.target.value })}
                    className={`h-9 ${editingAddress ? "glass-input" : "opacity-80"}`}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">State</Label>
                  <Input
                    value={address.state}
                    disabled={!editingAddress}
                    onChange={(e) => setAddress({ ...address, state: e.target.value })}
                    className={`h-9 ${editingAddress ? "glass-input" : "opacity-80"}`}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">ZIP</Label>
                  <Input
                    value={address.zip}
                    disabled={!editingAddress}
                    onChange={(e) => setAddress({ ...address, zip: e.target.value })}
                    className={`h-9 ${editingAddress ? "glass-input" : "opacity-80"}`}
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Country</Label>
                <Input
                  value={address.country}
                  disabled={!editingAddress}
                  onChange={(e) => setAddress({ ...address, country: e.target.value })}
                  className={`h-9 ${editingAddress ? "glass-input" : "opacity-80"}`}
                />
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Billing History */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
      >
        <Card className="card-hover">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Receipt className="h-5 w-5 text-primary" />
                  Billing History
                </CardTitle>
                <CardDescription>Download your past invoices</CardDescription>
              </div>
              <Badge variant="secondary" className="capitalize">
                {data.invoices.length} invoices
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {data.invoices.length === 0 ? (
              <div className="flex flex-col items-center justify-center text-center py-12 px-6">
                <Receipt className="h-10 w-10 text-muted-foreground/40 mb-3" />
                <p className="text-sm font-medium">No invoices yet</p>
                <p className="text-xs text-muted-foreground mt-1 max-w-sm">
                  Invoices appear here once you upgrade to a paid plan or change
                  your subscription.
                </p>
              </div>
            ) : (
              <div className="max-h-96 overflow-y-auto scrollbar-thin">
                <Table>
                  <TableHeader className="sticky top-0 bg-card z-10">
                    <TableRow>
                      <TableHead className="pl-6">Date</TableHead>
                      <TableHead>Description</TableHead>
                      <TableHead>Invoice #</TableHead>
                      <TableHead className="text-right">Amount</TableHead>
                      <TableHead className="text-center">Status</TableHead>
                      <TableHead className="text-right pr-6">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.invoices.map((invoice) => (
                      <TableRow key={invoice.id}>
                        <TableCell className="pl-6 text-sm text-muted-foreground">
                          {new Date(invoice.date).toLocaleDateString(undefined, {
                            year: "numeric",
                            month: "short",
                            day: "numeric",
                          })}
                        </TableCell>
                        <TableCell className="text-sm font-medium">
                          {invoice.description}
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground font-mono">
                          {invoice.invoiceNumber}
                        </TableCell>
                        <TableCell className="text-sm font-semibold text-right">
                          ${invoice.amount.toFixed(2)}
                        </TableCell>
                        <TableCell className="text-center">
                          <StatusBadge status={invoice.status} />
                        </TableCell>
                        <TableCell className="text-right pr-6">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="card-hover h-8"
                            onClick={() => handleDownloadInvoice(invoice)}
                            disabled={invoice.status !== "paid"}
                          >
                            <Download className="h-3.5 w-3.5 mr-1" />
                            <span className="hidden sm:inline">Download</span>
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* Footer note */}
      <p className="text-xs text-muted-foreground text-center pt-2">
        <Lock className="h-3 w-3 inline-block mr-1" />
        Payments are securely processed. We never store your full card details.
      </p>
    </div>
  );
}
