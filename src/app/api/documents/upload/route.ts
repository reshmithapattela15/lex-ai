import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { aiJSON, LEGAL_PROMPTS } from "@/lib/ai";
import mammoth from "mammoth";
import { extractText, getDocumentProxy } from "unpdf";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB
const MAX_CONTENT_LENGTH = 100_000;
const ALLOWED_EXTENSIONS = ["pdf", "docx", "txt"];

interface DocumentMetadata {
  title?: string;
  type?: string;
  parties?: string;
  effectiveDate?: string;
  expiryDate?: string;
  jurisdiction?: string;
  paymentTerms?: string;
  confidentiality?: string;
  termination?: string;
  liability?: string;
}

function getExtension(fileName: string): string {
  return fileName.split(".").pop()?.toLowerCase() || "";
}

function removeExtension(fileName: string): string {
  return fileName.replace(/\.[^/.]+$/, "");
}

function cleanText(content: string): string {
  return content
    .replace(/\0/g, "")
    .replace(/\r\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, MAX_CONTENT_LENGTH);
}

async function extractFileText(
  file: File,
  extension: string
): Promise<string> {
  const arrayBuffer = await file.arrayBuffer();

  if (extension === "txt") {
    return cleanText(new TextDecoder("utf-8").decode(arrayBuffer));
  }

  if (extension === "docx") {
    const result = await mammoth.extractRawText({
      buffer: Buffer.from(arrayBuffer),
    });

    return cleanText(result.value);
  }

  if (extension === "pdf") {
    const pdf = await getDocumentProxy(new Uint8Array(arrayBuffer));

    if (pdf.numPages > 100) {
      throw new Error("PDF files cannot contain more than 100 pages.");
    }

    const result = await extractText(pdf, {
      mergePages: true,
    });

    const pdfText = Array.isArray(result.text)
      ? result.text.join("\n\n")
      : result.text;

    return cleanText(pdfText);
  }

  throw new Error("Unsupported file type.");
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const formData = await req.formData();
    const uploadedFile = formData.get("file");

    if (!(uploadedFile instanceof File)) {
      return NextResponse.json(
        { error: "Please select a file to upload." },
        { status: 400 }
      );
    }

    const extension = getExtension(uploadedFile.name);

    if (!ALLOWED_EXTENSIONS.includes(extension)) {
      return NextResponse.json(
        {
          error:
            "Unsupported file type. Please upload a PDF, DOCX or TXT file.",
        },
        { status: 400 }
      );
    }

    if (uploadedFile.size === 0) {
      return NextResponse.json(
        { error: "The selected file is empty." },
        { status: 400 }
      );
    }

    if (uploadedFile.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: "The file is too large. Maximum size is 10 MB." },
        { status: 400 }
      );
    }

    let content: string;

    try {
      content = await extractFileText(uploadedFile, extension);
    } catch (error) {
      console.error("Text extraction error:", error);

      return NextResponse.json(
        {
          error:
            error instanceof Error
              ? error.message
              : "The document text could not be extracted.",
        },
        { status: 400 }
      );
    }

    if (!content) {
      return NextResponse.json(
        {
          error:
            "No readable text was found. Scanned image-only PDFs are not currently supported.",
        },
        { status: 400 }
      );
    }

    // Save the extracted document first.
    let document = await db.document.create({
      data: {
        userId: user.id,
        title: removeExtension(uploadedFile.name),
        fileName: uploadedFile.name,
        fileType: extension,
        fileSize: uploadedFile.size,
        content,
        status: "uploaded",
      },
    });

    // Attempt AI metadata analysis.
    // If Gemini fails, the upload still remains successful.
    try {
      const metadata = await aiJSON<DocumentMetadata>(
        LEGAL_PROMPTS.DOCUMENT_INTELLIGENCE,
        `Analyze this legal document and extract its metadata:

${content.slice(0, 15_000)}`
      );

      document = await db.document.update({
        where: {
          id: document.id,
        },
        data: {
          title: metadata.title?.trim() || document.title,
          docType: metadata.type?.trim() || null,
          parties: metadata.parties?.trim() || null,
          effectiveDate: metadata.effectiveDate?.trim() || null,
          expiryDate: metadata.expiryDate?.trim() || null,
          jurisdiction: metadata.jurisdiction?.trim() || null,
          paymentTerms: metadata.paymentTerms?.trim() || null,
          status: "analyzed",
        },
      });
    } catch (analysisError) {
      console.error(
        "Initial AI analysis failed, but upload succeeded:",
        analysisError
      );
    }

    await db.historyItem.create({
      data: {
        userId: user.id,
        action: "upload",
        title: uploadedFile.name,
        meta: JSON.stringify({
          documentId: document.id,
          fileType: extension,
          fileSize: uploadedFile.size,
        }),
      },
    });

    return NextResponse.json(
      {
        success: true,
        message:
          document.status === "analyzed"
            ? "Document uploaded and analyzed successfully."
            : "Document uploaded successfully. AI analysis can be retried later.",
        document,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Document upload error:", error);

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Document upload failed. Please try again.",
      },
      { status: 500 }
    );
  }
}