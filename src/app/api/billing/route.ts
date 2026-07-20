import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

// ---------- Mock data (clearly marked) ----------
// Note: In production, these would come from a real billing provider (e.g. Stripe).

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

// Mock invoices (clearly mock - in production these come from Stripe)
function buildMockInvoices(plan: string): Array<{
  id: string;
  date: string;
  description: string;
  amount: number;
  status: "paid" | "pending" | "failed";
  invoiceNumber: string;
}> {
  if (plan === "free") {
    // Free plan has no real invoices, but show a couple of mock $0.00 ones for demo
    const today = new Date();
    return [
      {
        id: "inv-0",
        date: new Date(today.getFullYear(), today.getMonth(), 1).toISOString(),
        description: "LexAI Free Plan — No charge",
        amount: 0,
        status: "paid",
        invoiceNumber: "INV-0001",
      },
      {
        id: "inv-1",
        date: new Date(today.getFullYear(), today.getMonth() - 1, 1).toISOString(),
        description: "LexAI Free Plan — No charge",
        amount: 0,
        status: "paid",
        invoiceNumber: "INV-0000",
      },
    ];
  }

  const amount = plan === "pro" ? 29 : 99;
  const planName = plan.charAt(0).toUpperCase() + plan.slice(1);
  const today = new Date();

  // Build 7 historical invoices spanning the past 7 months
  return Array.from({ length: 7 }).map((_, i) => {
    const date = new Date(today.getFullYear(), today.getMonth() - i, 1);
    const status: "paid" | "pending" | "failed" =
      i === 0 ? (Math.random() > 0.7 ? "pending" : "paid") : "paid";
    return {
      id: `inv-${i}`,
      date: date.toISOString(),
      description: `LexAI ${planName} Plan — Monthly Subscription`,
      amount,
      status,
      invoiceNumber: `INV-${String(1000 + (6 - i)).padStart(4, "0")}`,
    };
  });
}

// Mock payment method (clearly mock)
const MOCK_PAYMENT_METHOD = {
  brand: "Visa",
  last4: "4242",
  expMonth: 12,
  expYear: 2027,
  name: "Card ending in 4242",
};

// Mock billing address (clearly mock - in production this would come from billing provider)
const MOCK_BILLING_ADDRESS = {
  name: "",
  company: "",
  line1: "",
  city: "",
  state: "",
  zip: "",
  country: "United States",
};

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const plan = user.plan || "free";
    const limits = PLAN_LIMITS[plan] ?? PLAN_LIMITS.free;

    // Query real usage counts from the database to make the usage stats feel real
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

    return NextResponse.json({
      currentPlan: plan,
      renewalDate: renewalDate.toISOString(),
      usage: {
        documents: { used: documentsCount, limit: limits.documents },
        chats: { used: messagesCount, limit: limits.chats },
        riskScans: { used: riskCount, limit: limits.riskScans },
        storage: { used: storageUsedMb, limit: limits.storage },
      },
      paymentMethod: MOCK_PAYMENT_METHOD,
      invoices: buildMockInvoices(plan),
      availablePlans: AVAILABLE_PLANS,
      billingAddress: {
        ...MOCK_BILLING_ADDRESS,
        name: user.name || "",
        company: user.company || "",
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
            from: user.plan,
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
            from: user.plan,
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
