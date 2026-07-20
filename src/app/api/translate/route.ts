import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { aiJSON, LEGAL_PROMPTS } from "@/lib/ai";

const languageNames: Record<string, string> = {
  en: "English",
  hi: "Hindi",
  es: "Spanish",
  fr: "French",
  de: "German",
  pt: "Portuguese",
  ar: "Arabic",
  zh: "Chinese",
  ja: "Japanese",
  ko: "Korean",
  it: "Italian",
  nl: "Dutch",
};

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { documentId, sourceLanguage, targetLanguage } = await req.json();

    if (!documentId || !sourceLanguage || !targetLanguage) {
      return NextResponse.json(
        { error: "documentId, sourceLanguage, and targetLanguage are required" },
        { status: 400 }
      );
    }

    if (sourceLanguage === targetLanguage) {
      return NextResponse.json(
        { error: "Source and target languages must be different" },
        { status: 400 }
      );
    }

    const document = await db.document.findFirst({
      where: { id: documentId, userId: user.id },
    });

    if (!document) {
      return NextResponse.json({ error: "Document not found" }, { status: 404 });
    }

    const content = document.content || "";
    if (!content.trim()) {
      return NextResponse.json(
        { error: "Document has no content to translate" },
        { status: 400 }
      );
    }

    const sourceLangName = languageNames[sourceLanguage] || sourceLanguage;
    const targetLangName = languageNames[targetLanguage] || targetLanguage;

    const systemPrompt = `You are LexAI, an expert legal translator. Translate the provided legal text from ${sourceLangName} to ${targetLangName} while maintaining its legal meaning, formality, and structure. Provide an accurate translation that preserves legal terminology. You MUST respond with valid JSON only, no markdown, no code fences, no extra text.`;

    const userPrompt = `Translate the following legal document from ${sourceLangName} to ${targetLangName}. Preserve all legal terminology, formal language, and document structure.

Also identify key legal terms that were translated and how they were translated.

Respond ONLY with JSON in this exact format:
{
  "translatedContent": "the full translated document text",
  "keyTerms": [
    { "original": "original legal term", "translated": "translated legal term" }
  ]
}

Legal document to translate:

${content}`;

    const result = await aiJSON<{
      translatedContent: string;
      keyTerms: { original: string; translated: string }[];
    }>(systemPrompt, userPrompt);

    // Log to history
    await db.historyItem.create({
      data: {
        userId: user.id,
        action: "translation",
        title: document.title,
        meta: JSON.stringify({
          documentId,
          sourceLanguage: sourceLangName,
          targetLanguage: targetLangName,
          keyTermsCount: (result.keyTerms || []).length,
        }),
      },
    });

    return NextResponse.json({
      translatedContent: result.translatedContent || "",
      keyTerms: result.keyTerms || [],
      sourceLanguage: sourceLangName,
      targetLanguage: targetLangName,
    });
  } catch (error) {
    console.error("Translation error:", error);
    return NextResponse.json(
      { error: "Translation failed. Please try again." },
      { status: 500 }
    );
  }
}
