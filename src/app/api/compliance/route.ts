import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { aiJSON } from "@/lib/ai";

const COMPLIANCE_PROMPT = `You are LexAI, an expert compliance auditor. Analyze the provided legal document against the specified compliance frameworks and identify any compliance gaps. Respond ONLY with valid JSON in this exact format:
{
  "overallScore": <number 0-100>,
  "frameworks": [{
    "id": "gdpr",
    "name": "GDPR",
    "score": <number 0-100>,
    "status": "compliant|needs_attention|non_compliant",
    "requirements": [{ "name": "Requirement name", "status": "pass|fail|warning", "detail": "Explanation" }]
  }],
  "issues": [{ "severity": "critical|high|medium|low", "description": "Issue description", "recommendation": "How to fix", "reference": "Clause or section reference" }],
  "recommendations": ["Recommendation 1", "Recommendation 2"]
}

Compliance frameworks and their key requirements:
- GDPR: Data subject rights, consent, data processing legal basis, data protection officer, breach notification, cross-border transfers
- HIPAA: Protected health information safeguards, access controls, audit logs, breach notification, business associate agreements
- SOC 2: Security, availability, processing integrity, confidentiality, privacy principles
- CCPA: Consumer rights, data collection disclosure, opt-out mechanisms, data deletion, non-discrimination
- ISO 27001: Information security policies, risk assessment, access control, cryptography, incident management`;

interface ComplianceRequirement {
  name: string;
  status: "pass" | "fail" | "warning";
  detail: string;
}

interface ComplianceFramework {
  id: string;
  name: string;
  score: number;
  status: "compliant" | "needs_attention" | "non_compliant";
  requirements: ComplianceRequirement[];
}

interface ComplianceIssue {
  severity: "critical" | "high" | "medium" | "low";
  description: string;
  recommendation: string;
  reference: string;
}

interface ComplianceResult {
  overallScore: number;
  frameworks: ComplianceFramework[];
  issues: ComplianceIssue[];
  recommendations: string[];
}

const FRAMEWORK_NAMES: Record<string, string> = {
  gdpr: "GDPR",
  hipaa: "HIPAA",
  soc2: "SOC 2",
  ccpa: "CCPA",
  iso27001: "ISO 27001",
};

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { documentId, frameworks } = await req.json();

    if (!documentId || typeof documentId !== "string") {
      return NextResponse.json(
        { error: "Document ID is required" },
        { status: 400 }
      );
    }

    if (
      !frameworks ||
      !Array.isArray(frameworks) ||
      frameworks.length === 0
    ) {
      return NextResponse.json(
        { error: "At least one compliance framework must be selected" },
        { status: 400 }
      );
    }

    // Load document and verify ownership
    const document = await db.document.findFirst({
      where: { id: documentId, userId: user.id },
    });

    if (!document) {
      return NextResponse.json(
        { error: "Document not found" },
        { status: 404 }
      );
    }

    // Truncate content if too long
    const content =
      document.content.length > 10000
        ? document.content.slice(0, 10000) +
          "\n\n[... Document truncated for analysis ...]"
        : document.content;

    // Normalize framework ids
    const normalizedFrameworks = frameworks.map(
      (f: string) => String(f).toLowerCase().replace(/[\s-]/g, "")
    );

    const frameworkList = normalizedFrameworks
      .map((id: string) => {
        const name = FRAMEWORK_NAMES[id] || id.toUpperCase();
        return `${id.toUpperCase()} (${name})`;
      })
      .join(", ");

    const userPrompt = `Analyze this legal document for compliance with these frameworks: ${frameworkList}

Document Title: ${document.title}
Document Type: ${document.docType || "Unknown"}

Document Content:
${content}

Provide a comprehensive compliance assessment with overall score, per-framework scores and requirement checks, identified issues with severity and recommendations, and actionable improvement recommendations.`;

    const result = await aiJSON<ComplianceResult>(
      COMPLIANCE_PROMPT,
      userPrompt
    );

    // Validate and normalize the response
    const normalizedResult: ComplianceResult = {
      overallScore:
        typeof result.overallScore === "number"
          ? Math.max(0, Math.min(100, Math.round(result.overallScore)))
          : 0,
      frameworks: Array.isArray(result.frameworks)
        ? result.frameworks.map((fw) => ({
            id: fw.id || "unknown",
            name:
              fw.name ||
              FRAMEWORK_NAMES[fw.id] ||
              fw.id?.toUpperCase() ||
              "Unknown",
            score:
              typeof fw.score === "number"
                ? Math.max(0, Math.min(100, Math.round(fw.score)))
                : 0,
            status: [
              "compliant",
              "needs_attention",
              "non_compliant",
            ].includes(fw.status)
              ? fw.status
              : "needs_attention",
            requirements: Array.isArray(fw.requirements)
              ? fw.requirements.map((r) => ({
                  name: r.name || "Requirement",
                  status: ["pass", "fail", "warning"].includes(r.status)
                    ? r.status
                    : "warning",
                  detail: r.detail || "",
                }))
              : [],
          }))
        : [],
      issues: Array.isArray(result.issues)
        ? result.issues.map((iss) => ({
            severity: ["critical", "high", "medium", "low"].includes(
              iss.severity
            )
              ? iss.severity
              : "medium",
            description: iss.description || "",
            recommendation: iss.recommendation || "",
            reference: iss.reference || "",
          }))
        : [],
      recommendations: Array.isArray(result.recommendations)
        ? result.recommendations.filter(
            (r) => typeof r === "string" && r.trim().length > 0
          )
        : [],
    };

    // Log to history
    await db.historyItem.create({
      data: {
        userId: user.id,
        action: "compliance_check",
        title: `Compliance check: ${document.title}`,
        meta: JSON.stringify({
          documentId: document.id,
          documentTitle: document.title,
          frameworks: normalizedFrameworks,
          overallScore: normalizedResult.overallScore,
          issueCount: normalizedResult.issues.length,
        }),
      },
    });

    return NextResponse.json({ result: normalizedResult });
  } catch (error) {
    console.error("Compliance check error:", error);
    return NextResponse.json(
      { error: "Compliance check failed. Please try again." },
      { status: 500 }
    );
  }
}

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Get recent compliance checks from history
    const recentChecks = await db.historyItem.findMany({
      where: {
        userId: user.id,
        action: "compliance_check",
      },
      orderBy: { createdAt: "desc" },
      take: 20,
    });

    const checks = recentChecks.map((item) => {
      try {
        const meta = JSON.parse(item.meta || "{}");
        return {
          id: item.id,
          documentId: meta.documentId || "",
          documentTitle: meta.documentTitle || item.title,
          frameworks: Array.isArray(meta.frameworks) ? meta.frameworks : [],
          overallScore:
            typeof meta.overallScore === "number" ? meta.overallScore : 0,
          issueCount: typeof meta.issueCount === "number" ? meta.issueCount : 0,
          createdAt: item.createdAt,
        };
      } catch {
        return {
          id: item.id,
          documentId: "",
          documentTitle: item.title,
          frameworks: [],
          overallScore: 0,
          issueCount: 0,
          createdAt: item.createdAt,
        };
      }
    });

    // Calculate stats
    const totalChecks = checks.length;
    const avgScore =
      totalChecks > 0
        ? Math.round(
            checks.reduce((sum, c) => sum + c.overallScore, 0) / totalChecks
          )
        : 0;
    const totalIssues = checks.reduce((sum, c) => sum + c.issueCount, 0);
    const frameworksSupported = Object.keys(FRAMEWORK_NAMES).length;

    return NextResponse.json({
      checks,
      stats: {
        frameworksSupported,
        documentsChecked: totalChecks,
        avgComplianceScore: avgScore,
        issuesResolved: Math.max(0, totalIssues - checks.length),
        totalIssues,
      },
    });
  } catch (error) {
    console.error("Get compliance checks error:", error);
    return NextResponse.json(
      { error: "Failed to fetch compliance checks" },
      { status: 500 }
    );
  }
}
