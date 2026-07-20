import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { aiJSON } from "@/lib/ai";

const DICTIONARY_PROMPT = `You are LexAI, an expert legal dictionary. When given a legal term, provide a comprehensive explanation in plain English that a non-lawyer can understand. Respond ONLY with valid JSON in this exact format:
{
  "term": "the legal term",
  "definition": "clear plain-English definition (2-4 sentences)",
  "example": "an example of how this term is used in a contract or legal context",
  "relatedTerms": ["related term 1", "related term 2", "related term 3"],
  "category": "one of: Contract Law, Corporate Law, IP Law, Employment Law, Property Law, Tort Law, Criminal Law, Tax Law, Civil Procedure, Family Law"
}`;

interface DictEntry {
  term: string;
  definition: string;
  example: string;
  relatedTerms: string[];
  category: string;
}

// In-memory cache for dictionary lookups (per server instance)
const dictionaryCache = new Map<string, DictEntry>();

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { term } = await req.json();

    if (!term || typeof term !== "string") {
      return NextResponse.json(
        { error: "Term is required" },
        { status: 400 }
      );
    }

    const normalizedTerm = term.trim().toLowerCase();

    // Check cache first
    const cached = dictionaryCache.get(normalizedTerm);
    if (cached) {
      await db.historyItem.create({
        data: {
          userId: user.id,
          action: "dictionary",
          title: `Looked up: ${cached.term}`,
          meta: JSON.stringify({ term: cached.term, category: cached.category }),
        },
      });

      return NextResponse.json({ entry: cached });
    }

    const result = await aiJSON<DictEntry>(
      DICTIONARY_PROMPT,
      `Define this legal term: "${term.trim()}"\n\nProvide a clear definition, a real-world contract example, 3-5 related legal terms, and the appropriate legal category.`
    );

    // Validate and normalize the response
    const entry: DictEntry = {
      term: result.term || term.trim(),
      definition: result.definition || "Definition not available.",
      example: result.example || "No example available.",
      relatedTerms: Array.isArray(result.relatedTerms)
        ? result.relatedTerms.slice(0, 5)
        : [],
      category: result.category || "Contract Law",
    };

    // Cache the result
    dictionaryCache.set(normalizedTerm, entry);

    // Log to history
    await db.historyItem.create({
      data: {
        userId: user.id,
        action: "dictionary",
        title: `Looked up: ${entry.term}`,
        meta: JSON.stringify({ term: entry.term, category: entry.category }),
      },
    });

    return NextResponse.json({ entry });
  } catch (error) {
    console.error("Dictionary lookup error:", error);
    return NextResponse.json(
      { error: "Dictionary lookup failed. Please try again." },
      { status: 500 }
    );
  }
}

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Get recent dictionary lookups from history
    const recentLookups = await db.historyItem.findMany({
      where: {
        userId: user.id,
        action: "dictionary",
      },
      orderBy: { createdAt: "desc" },
      take: 10,
    });

    const lookups = recentLookups.map((item) => {
      try {
        const meta = JSON.parse(item.meta || "{}");
        return {
          id: item.id,
          term: meta.term || item.title.replace("Looked up: ", ""),
          category: meta.category || "",
          lookedUpAt: item.createdAt,
        };
      } catch {
        return {
          id: item.id,
          term: item.title.replace("Looked up: ", ""),
          category: "",
          lookedUpAt: item.createdAt,
        };
      }
    });

    return NextResponse.json({ lookups });
  } catch (error) {
    console.error("Get dictionary lookups error:", error);
    return NextResponse.json(
      { error: "Failed to fetch recent lookups" },
      { status: 500 }
    );
  }
}
