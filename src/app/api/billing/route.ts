import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

// ---------- Plan configuration (real product catalog) ----------

const PLAN_LIMITS: Record<
  string,
  { documents: number; chats: number; riskScans: number; storage: number }
> = {
  free: { documents: 10, chats: 50, riskScans: 5, storage: 100 },
  pro: { documents: 100, chats: 1000, riskScans: 100, storage: 2048 },
  enterprise: { documents: 10000, chats: 100000, riskScans: 10000, storage: 51200 },
};

const AVAILABLE_PLANS = [
  {
    id: "free",
    name: "Free",
    price: 0,
    description: "Perfect for trying out LexAI",
    features: [
      "10 documents per month",
      "50 AI chat messages",
      "5 risk scans",
      "100 MB storage",
      "Basic clause extraction",
      "Community support",
    ],
  },
  {
    id: "pro",
    name: "Pro",
    price: 29,
    description: "For legal professionals & small firms",
    features: [
      "100 documents per month",
      "1,000 AI chat messages",
      "100 risk scans",
      "2 GB storage",
      "Advanced AI risk detection",
      "Case law search",
      "Priority email support",
      "Document translation",
    ],
    popular: true,
    highlighted: true,
  },
  {
    id: "enterprise",
    name: "Enterprise",
    price: 99,
    description: "For large firms and organizations",
    features: [
      "10,000 documents per month",
      "100,000 AI chat messages",
      "10,000 risk scans",
      "50 GB storage",
      "Team collaboration",
      "Custom AI models",
      "API access",
      "Dedicated account manager",
      "SLA & 24/7 support",
    ],
    highlighted: true,
  },
];

// Build a real invoice history from the user's billing HistoryItems.
// Returns an empty array when the user has never changed plans or paid.
async function buildInvoiceHistory(
  userId: string,
  plan: string
): Promise<
  Array<{
    id: string;
    date: string;
    description: string;
    amount: number;
    status: "paid" | "pending" | "failed";
    invoiceNumber: string;
  }>
> {
  const billingEvents = await db.historyItem.findMany({
    where: { userId, action: "billing" },
    orderBy: { createdAt: "desc" },
  });

  const invoices: Array<{
    id: string;
    date: string;
    description: string;
    amount: number;
    status: "paid" | "pending" | "failed";
    invoiceNumber: string;
  }> = [];

  billingEvents.forEach((event, idx) => {
    let meta: { type?: string; from?: string; to?: string } = {};
    try {
      meta = JSON.parse(event.meta || "{}");
    } catch {
      meta = {};
    }

    // Only generate an invoice for plan changes that resulted in a paid plan
    if (meta.type === "change_plan" && meta.to && meta.to !== "free") {
      const amount = meta.to === "pro" ? 29 : 99;
      const planName = meta.to.charAt(0).toUpperCase() + meta.to.slice(1);
      invoices.push({
        id: event.id,
        date: event.createdAt.toISOString(),
        description: `LexAI ${planName} Plan — Monthly Subscription`,
        amount,
        status: "paid",
        invoiceNumber: `INV-${String(1000 + idx).padStart(4, "0")}`,
      });
    }
  });

  // If user is currently on a paid plan but has no billing history yet,
  // show a single "pending" invoice for the current period.
  if (invoices.length === 0 && plan !== "free") {
    const amount = plan === "pro" ? 29 : 99;
    const planName = plan.charAt(0).toUpperCase() + plan.slice(1);
    invoices.push({
      id: "current-period",
      date: new Date().toISOString(),
      description: `LexAI ${planName} Plan — Current Period`,
      amount,
      status: "pending",
      invoiceNumber: `INV-${String(1000).padStart(4, "0")}`,
    });
  }

  return invoices;
}

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const plan = user.plan || "free";
    const limits = PLAN_LIMITS[plan] ?? PLAN_LIMITS.free;

    // Query real usage counts from the database
    const [documentsCount, chatsCount, messagesCount, riskCount, storageAgg] =
      await Promise.all([
        db.document.count({ where: { userId: user.id } }),
        db.chat.count({ where: { userId: user.id } }),
        db.message.count({
          where: { chat: { userId: user.id } },
        }),
        db.risk.count({
          where: { document: { userId: user.id } },
        }),
        db.document.aggregate({
          where: { userId: user.id },
          _sum: { fileSize: true },
        }),
      ]);

    const storageUsedMb = Math.round(
      (storageAgg._sum.fileSize ?? 0) / (1024 * 1024)
    );

    // Renewal date: next month on the 1st
    const now = new Date();
    const renewalDate = new Date(now.getFullYear(), now.getMonth() + 1, 1);

    // Real invoices derived from billing history items
    const invoices = await buildInvoiceHistory(user.id, plan);

    return NextResponse.json({
      currentPlan: plan,
      renewalDate: renewalDate.toISOString(),
      usage: {
        documents: { used: documentsCount, limit: limits.documents },
        chats: { used: messagesCount, limit: limits.chats },
        riskScans: { used: riskCount, limit: limits.riskScans },
        storage: { used: storageUsedMb, limit: limits.storage },
      },
      // No payment method on file until the user adds one
      paymentMethod: null,
      invoices,
      availablePlans: AVAILABLE_PLANS,
      billingAddress: {
        name: user.name || "",
        company: user.company || "",
        line1: "",
        city: "",
        state: "",
        zip: "",
        country: "",
      },
      _meta: {
        documentsCount,
        chatsCount,
        messagesCount,
        riskCount,
      },
    });
  } catch (error) {
    console.error("Get billing error:", error);
    return NextResponse.json(
      { error: "Failed to fetch billing information" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { action, plan } = body as {
      action: "change_plan" | "update_payment" | "cancel_subscription";
      plan?: string;
    };

    if (!action) {
      return NextResponse.json(
        { error: "Missing action parameter" },
        { status: 400 }
      );
    }

    if (action === "change_plan") {
      if (!plan || !PLAN_LIMITS[plan]) {
        return NextResponse.json(
          { error: "Invalid plan specified" },
          { status: 400 }
        );
      }

      const previousPlan = user.plan || "free";
      await db.user.update({
        where: { id: user.id },
        data: { plan },
      });

      await db.historyItem.create({
        data: {
          userId: user.id,
          action: "billing",
          title: `Changed plan to ${plan}`,
          meta: JSON.stringify({
            type: "change_plan",
            from: previousPlan,
            to: plan,
            timestamp: new Date().toISOString(),
          }),
        },
      });

      return NextResponse.json({
        success: true,
        currentPlan: plan,
        message: `Plan changed to ${plan}`,
      });
    }

    if (action === "update_payment") {
      await db.historyItem.create({
        data: {
          userId: user.id,
          action: "billing",
          title: "Payment method updated",
          meta: JSON.stringify({
            type: "update_payment",
            timestamp: new Date().toISOString(),
          }),
        },
      });

      return NextResponse.json({
        success: true,
        message: "Payment method updated",
      });
    }

    if (action === "cancel_subscription") {
      const previousPlan = user.plan || "free";
      await db.user.update({
        where: { id: user.id },
        data: { plan: "free" },
      });

      await db.historyItem.create({
        data: {
          userId: user.id,
          action: "billing",
          title: "Subscription cancelled — downgraded to Free",
          meta: JSON.stringify({
            type: "cancel_subscription",
            from: previousPlan,
            to: "free",
            timestamp: new Date().toISOString(),
          }),
        },
      });

      return NextResponse.json({
        success: true,
        currentPlan: "free",
        message: "Subscription cancelled",
      });
    }

    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  } catch (error) {
    console.error("Billing POST error:", error);
    return NextResponse.json(
      { error: "Failed to process billing action" },
      { status: 500 }
    );
  }
}
