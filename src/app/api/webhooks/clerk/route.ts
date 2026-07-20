import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { isClerkEnabled } from "@/lib/clerk-config";

interface ClerkEmail {
  email_address: string;
}
interface ClerkUserEventData {
  id: string;
  email_addresses?: ClerkEmail[];
  first_name?: string | null;
  last_name?: string | null;
  username?: string | null;
  image_url?: string | null;
  deleted?: boolean;
}
interface ClerkWebhookEvent {
  type: string;
  data: ClerkUserEventData;
}

export async function POST(req: NextRequest) {
  if (!isClerkEnabled) {
    return NextResponse.json(
      { ok: false, reason: "clerk_not_configured" },
      { status: 200 }
    );
  }

  const webhookSecret = process.env.CLERK_WEBHOOK_SECRET;
  if (!webhookSecret) {
    // Nothing we can verify against — acknowledge without processing.
    return NextResponse.json({ ok: true, synced: false }, { status: 200 });
  }

  const svixId = req.headers.get("svix-id");
  const svixTimestamp = req.headers.get("svix-timestamp");
  const svixSignature = req.headers.get("svix-signature");

  if (!svixId || !svixTimestamp || !svixSignature) {
    return NextResponse.json(
      { error: "Missing svix headers" },
      { status: 400 }
    );
  }

  const payload = await req.json();
  const body = JSON.stringify(payload);

  let event: ClerkWebhookEvent;
  try {
    const { Webhook } = await import("svix");
    const wh = new Webhook(webhookSecret);
    event = wh.verify(body, {
      "svix-id": svixId,
      "svix-timestamp": svixTimestamp,
      "svix-signature": svixSignature,
    }) as ClerkWebhookEvent;
  } catch {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  try {
    if (event.type === "user.deleted" || event.data.deleted) {
      if (event.data.id) {
        await db.user
          .deleteMany({ where: { clerkId: event.data.id } })
          .catch(() => null);
      }
    } else if (
      event.type === "user.created" ||
      event.type === "user.updated"
    ) {
      const email = event.data.email_addresses?.[0]?.email_address;
      if (email && event.data.id) {
        const existing = await db.user.findFirst({
          where: { OR: [{ clerkId: event.data.id }, { email }] },
        });
        const name = [event.data.first_name, event.data.last_name]
          .filter(Boolean)
          .join(" ")
          .trim();

        if (existing) {
          await db.user.update({
            where: { id: existing.id },
            data: {
              clerkId: event.data.id,
              email,
              name: name || existing.name,
              avatar: event.data.image_url ?? existing.avatar,
            },
          });
        } else {
          const user = await db.user.create({
            data: {
              clerkId: event.data.id,
              email,
              name: name || null,
              avatar: event.data.image_url ?? null,
              role: "lawyer",
              plan: "free",
            },
          });
          await db.settings
            .create({ data: { userId: user.id } })
            .catch(() => null);
        }
      }
    }
  } catch (error) {
    console.error("Clerk webhook sync error:", error);
  }

  return NextResponse.json({ ok: true, synced: true });
}
