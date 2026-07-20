import ZAI from "z-ai-web-dev-sdk";

let zaiInstance: Awaited<ReturnType<typeof ZAI.create>> | null = null;

export async function getZAI() {
  if (!zaiInstance) {
    zaiInstance = await ZAI.create();
  }
  return zaiInstance;
}

export async function aiChat(
  messages: { role: "system" | "user" | "assistant"; content: string }[]
): Promise<string> {
  try {
    const zai = await getZAI();
    const completion = await zai.chat.completions.create({
      messages: messages as any,
      thinking: { type: "disabled" },
    });
    return completion.choices[0]?.message?.content || "";
  } catch (error) {
    console.error("AI Chat error:", error);
    throw new Error("AI service unavailable");
  }
}

export async function aiJSON<T>(
  systemPrompt: string,
  userPrompt: string
): Promise<T> {
  const fullPrompt = `${systemPrompt}\n\nYou MUST respond with valid JSON only, no markdown, no code fences, no extra text. The response must be parseable by JSON.parse().`;
  const raw = await aiChat([
    { role: "system", content: fullPrompt },
    { role: "user", content: userPrompt },
  ]);

  // Strip markdown code fences if present
  let cleaned = raw.trim();
  if (cleaned.startsWith("```")) {
    cleaned = cleaned.replace(/^```(?:json)?\s*\n?/, "").replace(/\n?```$/, "");
  }

  try {
    return JSON.parse(cleaned) as T;
  } catch {
    // Try to find JSON in the response
    const match = cleaned.match(/\{[\s\S]*\}/);
    if (match) {
      try {
        return JSON.parse(match[0]) as T;
      } catch {}
    }
    throw new Error("Failed to parse AI response as JSON");
  }
}

// Legal AI Prompts
export const LEGAL_PROMPTS = {
  DOCUMENT_INTELLIGENCE: `You are LexAI, an expert legal document analyst. Analyze the provided legal document and extract key metadata. Respond ONLY with JSON in this exact format:
{
  "title": "document title",
  "type": "contract type (e.g. NDA, Employment Agreement, Service Agreement, Lease, etc.)",
  "parties": "names of parties involved",
  "effectiveDate": "effective date if mentioned",
  "expiryDate": "expiry date if mentioned",
  "jurisdiction": "governing law/jurisdiction",
  "paymentTerms": "payment terms summary",
  "confidentiality": "confidentiality clause summary or 'Not specified'",
  "termination": "termination clause summary or 'Not specified'",
  "liability": "liability clause summary or 'Not specified'"
}`,

  CLAUSE_EXPLANATION: `You are LexAI, an expert legal assistant. Explain legal clauses in simple, clear English that a non-lawyer can understand. For each clause, provide a plain-English explanation of what it means and its implications. Respond ONLY with JSON array:
[
  {
    "title": "clause name",
    "originalText": "the original clause text (shortened if very long)",
    "explanation": "simple English explanation"
  }
]`,

  RISK_DETECTION: `You are LexAI, an expert legal risk analyst. Analyze the document for legal risks including: missing signatures, unclear payment terms, unlimited liability, termination risks, hidden obligations, confidentiality issues, auto-renewal risks. Respond ONLY with JSON:
{
  "risks": [
    {
      "type": "risk type",
      "severity": "low|medium|high|critical",
      "text": "the exact risky text from document",
      "suggestion": "recommended fix"
    }
  ],
  "overallScore": "low|medium|high|critical"
}`,

  CONTRACT_SUMMARY: `You are LexAI, an expert legal assistant. Generate a clear summary of the legal document. Respond ONLY with JSON:
{
  "shortSummary": "2-3 sentence summary",
  "detailedSummary": "comprehensive paragraph summary",
  "executiveSummary": "bullet points of key takeaways (use \\n for line breaks)",
  "bulletSummary": "key points as bullet list (use \\n for line breaks)"
}`,

  TIMELINE: `You are LexAI, an expert legal analyst. Extract key dates and events from the document to build a timeline. Respond ONLY with JSON array:
[
  {
    "title": "event name",
    "date": "date in readable format",
    "description": "what happens on this date"
  }
]`,

  CLAUSE_SUGGESTION: `You are LexAI, an expert legal drafter. Generate a professional legal clause. Respond ONLY with the clause text, professionally written, ready to use in a contract.`,

  LEGAL_NOTICE: `You are LexAI, an expert legal drafter. Generate a professional, formal legal notice based on the provided details. The notice should be properly formatted with sender details, date, recipient details, subject, body, and closing. Use formal legal language.`,

  CASE_SEARCH: `You are LexAI, an expert legal researcher. Generate relevant case law examples for the given query. Respond ONLY with JSON array:
[
  {
    "title": "case name",
    "court": "court name",
    "summary": "case summary",
    "judgement": "judgement outcome",
    "citation": "legal citation",
    "date": "date of judgement",
    "relatedCases": "related case names comma separated"
  }
]`,

  COMPARISON: `You are LexAI, an expert legal analyst. Compare two contracts and identify differences. Respond ONLY with JSON:
{
  "differences": [
    {
      "category": "clause category (e.g. Payment, Termination, Liability)",
      "documentA": "text from document A",
      "documentB": "text from document B",
      "status": "added|removed|modified"
    }
  ],
  "summary": "overall comparison summary"
}`,

  TRANSLATION: `You are LexAI, an expert legal translator. Translate the legal text while maintaining its legal meaning and formality. Provide an accurate translation that preserves legal terminology.`,

  CHAT: `You are LexAI, an AI legal assistant. Answer the user's questions based ONLY on the provided document context. If the answer is not in the document, say "I couldn't find this information in the uploaded document." Be concise and accurate. Cite the relevant section when possible.`,
};
