import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getGemini } from "@/lib/ai";

const MAX_AUDIO_SIZE = 20 * 1024 * 1024;

const ALLOWED_AUDIO_TYPES = [
  "audio/mpeg",
  "audio/mp3",
  "audio/wav",
  "audio/x-wav",
  "audio/webm",
  "audio/mp4",
  "audio/m4a",
  "audio/ogg",
];

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const formData = await request.formData();
    const audioFile = formData.get("audio");

    if (!(audioFile instanceof File)) {
      return NextResponse.json(
        { error: "No audio file provided" },
        { status: 400 }
      );
    }

    if (audioFile.size === 0) {
      return NextResponse.json(
        { error: "The audio file is empty" },
        { status: 400 }
      );
    }

    if (audioFile.size > MAX_AUDIO_SIZE) {
      return NextResponse.json(
        { error: "Audio file must be smaller than 20 MB" },
        { status: 400 }
      );
    }

    const mimeType = audioFile.type || "audio/webm";

    if (!ALLOWED_AUDIO_TYPES.includes(mimeType)) {
      return NextResponse.json(
        { error: `Unsupported audio format: ${mimeType}` },
        { status: 400 }
      );
    }

    const arrayBuffer = await audioFile.arrayBuffer();
    const base64Audio = Buffer.from(arrayBuffer).toString("base64");

    const gemini = getGemini();

    const response = await gemini.models.generateContent({
      model: "gemini-3.6-flash",
      contents: [
        {
          role: "user",
          parts: [
            {
              text: `Transcribe this audio accurately.

Return only the spoken words.
Do not add explanations, headings, timestamps, or Markdown.
Preserve the language used by the speaker.
If there is no understandable speech, return an empty response.`,
            },
            {
              inlineData: {
                mimeType,
                data: base64Audio,
              },
            },
          ],
        },
      ],
    });

    const transcript = response.text?.trim() ?? "";

    if (!transcript) {
      return NextResponse.json(
        { error: "No understandable speech was detected" },
        { status: 422 }
      );
    }

    return NextResponse.json({
      text: transcript,
    });
  } catch (error) {
    console.error("Gemini speech recognition error:", error);

    return NextResponse.json(
      { error: "Speech recognition failed. Please try again." },
      { status: 500 }
    );
  }
}