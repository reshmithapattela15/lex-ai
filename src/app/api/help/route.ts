import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { randomUUID } from "crypto";

// ---------- GET: Return knowledge base articles, FAQs, and system status ----------

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Mock knowledge base articles
    const articles = [
      {
        id: "art-1",
        title: "Getting Started with LexAI",
        description:
          "A step-by-step guide to setting up your account, uploading your first document, and navigating the dashboard.",
        readTime: "5 min",
        category: "Getting Started",
      },
      {
        id: "art-2",
        title: "Understanding Risk Scores",
        description:
          "Learn how LexAI's AI-powered risk detection analyzes clauses and assigns risk scores to identify potential issues.",
        readTime: "7 min",
        category: "AI Features",
      },
      {
        id: "art-3",
        title: "Contract Review Best Practices",
        description:
          "Tips and strategies for conducting thorough contract reviews using LexAI's intelligent analysis and comparison tools.",
        readTime: "6 min",
        category: "Best Practices",
      },
      {
        id: "art-4",
        title: "AI Chat Tips & Tricks",
        description:
          "Get the most from LexAI's AI chat with prompt engineering tips, context setting, and advanced conversation techniques.",
        readTime: "4 min",
        category: "AI Features",
      },
    ];

    // Mock FAQs
    const faqs = [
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
          "Yes! Use the Compare Contracts tool from the sidebar. Select two documents from your library, and LexAI will generate a side-by-side comparison highlighting differences in clauses, terms, obligations, and risk levels.",
      },
      {
        id: "faq-5",
        question: "How accurate is the legal dictionary?",
        answer:
          "Our legal dictionary contains over 25,000 terms curated by legal professionals and updated regularly. It covers terms from multiple jurisdictions and includes contextual usage examples.",
      },
      {
        id: "faq-6",
        question: "Is my data secure and encrypted?",
        answer:
          "Absolutely. All documents are encrypted at rest using AES-256 and in transit using TLS 1.3. We are SOC 2 Type II compliant and follow strict data handling procedures. Your documents are never shared with third parties.",
      },
      {
        id: "faq-7",
        question: "Can I translate documents to other languages?",
        answer:
          "Yes, LexAI supports translation of legal documents to over 15 languages including Spanish, French, German, Hindi, and Mandarin. The Translation tool preserves legal terminology and formatting.",
      },
      {
        id: "faq-8",
        question: "How do I generate a legal notice?",
        answer:
          "Go to the Legal Notices section from the sidebar, select the type of notice you need, fill in the required details, and LexAI will draft a professional notice. You can customize and export it as PDF.",
      },
      {
        id: "faq-9",
        question: "What's included in the Pro plan?",
        answer:
          "The Pro plan includes 100 documents per month, 1,000 AI chat messages, 100 risk scans, 2 GB storage, advanced AI risk detection, case law search, priority email support, and document translation.",
      },
      {
        id: "faq-10",
        question: "How do I cancel my subscription?",
        answer:
          "Go to Billing in your account settings and click 'Cancel Subscription'. Your access continues until the end of the current billing period. You can reactivate anytime.",
      },
      {
        id: "faq-11",
        question: "Can I share documents with my team?",
        answer:
          "Yes, the Document Sharing feature allows you to share documents with team members. Pro and Enterprise plans support team workspaces with role-based permissions.",
      },
      {
        id: "faq-12",
        question: "How do I search case law?",
        answer:
          "Use the Case Law Search tool from the sidebar. Enter keywords, case names, or legal concepts, and LexAI will search across multiple jurisdictions. You can filter by court, date range, and relevance.",
      },
      {
        id: "faq-13",
        question: "What jurisdictions are supported?",
        answer:
          "LexAI currently supports United States (federal and all 50 states), United Kingdom, India, Canada, and Australia. We're continuously expanding our jurisdiction coverage.",
      },
      {
        id: "faq-14",
        question: "How do I customize a template?",
        answer:
          "Browse the Templates section and select a template that matches your needs. Click 'Customize' to open the editor where you can modify clauses, terms, and formatting.",
      },
      {
        id: "faq-15",
        question: "Can I export documents as PDF?",
        answer:
          "Yes, all documents, reports, and generated notices can be exported as PDF. You can also export to DOCX format. The export preserves formatting, headers, and any annotations.",
      },
    ];

    // System status (mock — in production, this would check real service health)
    const systemStatus = [
      { name: "AI Engine", status: "operational" as const },
      { name: "Document Processing", status: "operational" as const },
      { name: "Search Service", status: "operational" as const },
      { name: "API Gateway", status: "operational" as const },
      { name: "Storage", status: "operational" as const },
    ];

    return NextResponse.json({
      articles,
      faqs,
      systemStatus,
    });
  } catch (error) {
    console.error("Help GET error:", error);
    return NextResponse.json(
      { error: "Failed to fetch help data" },
      { status: 500 }
    );
  }
}

// ---------- POST: Submit a support ticket ----------

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { name, email, subject, message } = body as {
      name: string;
      email: string;
      subject: string;
      message: string;
    };

    // Validate all fields are non-empty
    if (!name?.trim() || !email?.trim() || !subject?.trim() || !message?.trim()) {
      return NextResponse.json(
        { error: "All fields are required" },
        { status: 400 }
      );
    }

    const ticketId = `TKT-${randomUUID().slice(0, 8).toUpperCase()}`;

    // Log to HistoryItem
    await db.historyItem.create({
      data: {
        userId: user.id,
        action: "support_ticket",
        title: `Support ticket: ${subject}`,
        meta: JSON.stringify({
          ticketId,
          name,
          email,
          subject,
          message,
          timestamp: new Date().toISOString(),
        }),
      },
    });

    return NextResponse.json({
      success: true,
      ticketId,
    });
  } catch (error) {
    console.error("Help POST error:", error);
    return NextResponse.json(
      { error: "Failed to submit support ticket" },
      { status: 500 }
    );
  }
}
