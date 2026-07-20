import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

const VALID_STEPS = [
  "welcome",
  "profile",
  "practice_areas",
  "preferences",
  "documents",
  "complete",
] as const;

type OnboardingStep = (typeof VALID_STEPS)[number];

function isValidStep(step: unknown): step is OnboardingStep {
  return typeof step === "string" && (VALID_STEPS as readonly string[]).includes(step);
}

/**
 * GET /api/onboarding
 * Returns the current onboarding status for the authenticated user.
 * Reads the HistoryItem table for action="onboarding_complete" entries.
 */
export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Look for onboarding_complete markers
    const completedItems = await db.historyItem.findMany({
      where: {
        userId: user.id,
        action: "onboarding_complete",
      },
      orderBy: { createdAt: "desc" },
      take: 1,
    });

    // Look for individual step progress
    const stepItems = await db.historyItem.findMany({
      where: {
        userId: user.id,
        action: "onboarding_step",
      },
      orderBy: { createdAt: "asc" },
    });

    const completedSteps: string[] = [];
    for (const item of stepItems) {
      try {
        const meta = JSON.parse(item.meta || "{}");
        if (typeof meta.step === "string" && !completedSteps.includes(meta.step)) {
          completedSteps.push(meta.step);
        }
      } catch {
        // ignore malformed entries
      }
    }

    const isCompleted = completedItems.length > 0;

    // Determine current step based on what's been completed.
    // The next incomplete step is the "current" step. If all complete, point at "complete".
    let currentStep = 0;
    if (isCompleted) {
      currentStep = VALID_STEPS.length - 1; // index of "complete"
    } else {
      // count completed steps that are part of VALID_STEPS
      const knownCompleted = completedSteps.filter((s) =>
        (VALID_STEPS as readonly string[]).includes(s)
      );
      currentStep = Math.min(knownCompleted.length, VALID_STEPS.length - 1);
    }

    return NextResponse.json({
      completed: isCompleted,
      completedSteps,
      currentStep,
    });
  } catch (error) {
    console.error("Onboarding GET error:", error);
    return NextResponse.json(
      { error: "Failed to fetch onboarding status" },
      { status: 500 }
    );
  }
}

/**
 * POST /api/onboarding
 * Logs an onboarding step (or final completion) to the HistoryItem table.
 * Body: { step: OnboardingStep, data?: Record<string, unknown> }
 */
export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const step = body?.step;
    const data =
      body?.data && typeof body.data === "object" ? body.data : {};

    if (!isValidStep(step)) {
      return NextResponse.json(
        { error: "Invalid or missing step" },
        { status: 400 }
      );
    }

    const isComplete = step === "complete";

    const meta = JSON.stringify({
      step,
      data,
      timestamp: new Date().toISOString(),
    });

    await db.historyItem.create({
      data: {
        userId: user.id,
        action: isComplete ? "onboarding_complete" : "onboarding_step",
        title: isComplete
          ? "Onboarding completed"
          : `Onboarding step: ${step}`,
        meta,
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Onboarding POST error:", error);
    return NextResponse.json(
      { error: "Failed to save onboarding progress" },
      { status: 500 }
    );
  }
}
