import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import ZAI from "z-ai-web-dev-sdk";

let zaiInstance: Awaited<ReturnType<typeof ZAI.create>> | null = null;

async function getZAI() {
  if (!zaiInstance) {
    zaiInstance = await ZAI.create();
  }
  return zaiInstance;
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await req.formData();
    const audioFile = formData.get("audio") as File | null;

    if (!audioFile) {
      return NextResponse.json({ error: "No audio file provided" }, { status: 400 });
    }

    // Convert audio to base64
    const arrayBuffer = await audioFile.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const base64Audio = buffer.toString("base64");

    const zai = await getZAI();

    const result = await (zai as any).asr.create({
      file: base64Audio,
    });

    const transcript = result?.text || result?.transcript || "";

    return NextResponse.json({ text: transcript });
  } catch (error) {
    console.error("ASR error:", error);
    return NextResponse.json(
      { error: "Speech recognition failed" },
      { status: 500 }
    );
  }
}
