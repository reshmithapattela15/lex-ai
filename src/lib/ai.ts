import { GoogleGenAI } from "@google/genai";

type AIMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

let geminiInstance: GoogleGenAI | null = null;

export function getGemini(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    throw new Error(
      "GEMINI_API_KEY is missing. Add it to your .env file."
    );
  }

  if (!geminiInstance) {
    geminiInstance = new GoogleGenAI({ apiKey });
  }

  return geminiInstance;
}

export async function aiChat(messages: AIMessage[]): Promise<string> {
  try {
    const gemini = getGemini();

    const systemInstruction = messages
      .filter((message) => message.role === "system")
      .map((message) => message.content)
      .join("\n\n");

    const contents = messages
      .filter((message) => message.role !== "system")
      .map((message) => ({
        role: message.role === "assistant" ? "model" : "user",
        parts: [{ text: message.content }],
      }));

    if (contents.length === 0) {
      throw new Error("No user message was provided.");
    }

    const response = await gemini.models.generateContent({
      model: "gemini-3.6-flash",
      contents: contents as any,
      config: systemInstruction
        ? {
            systemInstruction,
          }
        : undefined,
    });

    const text = response.text?.trim() ?? "";

    if (!text) {
      throw new Error("Gemini returned an empty response.");
    }

    return text;
  } catch (error) {
    console.error("Gemini AI error:", error);
    throw new Error("AI service unavailable");
  }
}

export async function aiJSON<T>(
  systemPrompt: string,
  userPrompt: string
): Promise<T> {
  const fullSystemPrompt = `${systemPrompt}

You MUST respond with valid JSON only.
Do not use Markdown.
Do not use code fences.
Do not include explanations outside the JSON.
The response must be directly parseable using JSON.parse().`;

  const rawResponse = await aiChat([
    {
      role: "system",
      content: fullSystemPrompt,
    },
    {
      role: "user",
      content: userPrompt,
    },
  ]);

  let cleanedResponse = rawResponse.trim();

  if (cleanedResponse.startsWith("```")) {
    cleanedResponse = cleanedResponse
      .replace(/^```(?:json)?\s*\n?/, "")
      .replace(/\n?```$/, "")
      .trim();
  }

  try {
    return JSON.parse(cleanedResponse) as T;
  } catch {
    const objectMatch = cleanedResponse.match(/\{[\s\S]*\}/);

    if (objectMatch) {
      try {
        return JSON.parse(objectMatch[0]) as T;
      } catch {
        // Continue to the array check below.
      }
    }

    const arrayMatch = cleanedResponse.match(/\[[\s\S]*\]/);

    if (arrayMatch) {
      try {
        return JSON.parse(arrayMatch[0]) as T;
      } catch {
        // Throw the final parsing error below.
      }
    }

    console.error("Invalid Gemini JSON response:", cleanedResponse);
    throw new Error("Failed to parse AI response as JSON");
  }
}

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

  RISK_DETECTION: `You are LexAI, an expert legal risk analyst. Analyze the document for legal risks including: missing signatures, unclear payment terms, unlimited liability, termination risks, hidden obligations, confidentiality issues, and auto-renewal risks. Respond ONLY with JSON:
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

  CLAUSE_SUGGESTION: `You are LexAI, an expert legal drafter. Generate a professional legal clause. Respond ONLY with the clause text, professionally written and ready to use in a contract.`,

  LEGAL_NOTICE: `You are LexAI, an expert legal drafter. Generate a professional, formal legal notice based on the provided details. The notice should be properly formatted with sender details, date, recipient details, subject, body, and closing. Use formal legal language.`,

  CASE_SEARCH: `You are LexAI, an expert legal researcher. Generate relevant case law examples for the given query. Clearly treat generated examples as research assistance that must be verified using authoritative legal sources. Do not invent citations. Respond ONLY with JSON array:
[
  {
    "title": "case name",
    "court": "court name",
    "summary": "case summary",
    "judgement": "judgement outcome",
    "citation": "verified legal citation or 'Verification required'",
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

  CHAT: `You are LexAI, an AI legal assistant. Answer the user's questions based ONLY on the provided document context. If the answer is not in the document, say "I couldn't find this information in the uploaded document." Be concise and accurate. Cite the relevant section when possible. State that the response is informational and not a substitute for professional legal advice when appropriate.`,
};