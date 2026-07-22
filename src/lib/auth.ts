import { db } from "@/lib/db";
import { cookies } from "next/headers";
import { createHmac } from "crypto";
import { isClerkEnabled } from "@/lib/clerk-config";

export interface SessionUser {
  id: string;
  email: string;
  name: string | null;
  avatar: string | null;
  role: string;
  company: string | null;
  plan: string;
  clerkId: string | null;
}

const SESSION_COOKIE = "lexai_session";
const SECRET = process.env.SESSION_SECRET;

if (!SECRET) {
  throw new Error("SESSION_SECRET is missing from environment variables");
}
// Stateless session token: base64(userId:expires:signature)
export async function createSession(userId: string): Promise<string> {
  const expires = Date.now() + 1000 * 60 * 60 * 24 * 7;
  const payload = `${userId}:${expires}`;

  const signature = createHmac("sha256", SECRET)
    .update(payload)
    .digest("hex");

  return Buffer.from(`${payload}:${signature}`).toString("base64");
}

function verifyToken(
  token: string
): { userId: string; expires: number } | null {
  try {
    const decoded = Buffer.from(token, "base64").toString("utf-8");
    const parts = decoded.split(":");

    if (parts.length !== 3) return null;

    const userId = parts[0];
    const expires = parseInt(parts[1]);
    const signature = parts[2];

    if (expires < Date.now()) return null;

    const payload = `${userId}:${expires}`;

    const expectedSignature = createHmac("sha256", SECRET)
      .update(payload)
      .digest("hex");

    if (signature !== expectedSignature) return null;

    return { userId, expires };
  } catch {
    return null;
  }
}

export async function hashPassword(password: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(password + "lexai_salt_2024");
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);

  return Array.from(new Uint8Array(hashBuffer))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

export async function verifyPassword(
  password: string,
  hashedPassword: string
): Promise<boolean> {
  const computedPassword = await hashPassword(password);
  return computedPassword === hashedPassword;
}

export async function setSessionCookie(token: string) {
  const cookieStore = await cookies();

  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
}

/**
 * Creates or updates the local database user using the Clerk user.
 */
export async function syncClerkUser(options: {
  clerkId: string;
  email: string;
  name?: string | null;
  avatar?: string | null;
  company?: string | null;
}): Promise<SessionUser> {
  let user = await db.user.findFirst({
    where: {
      OR: [
        { clerkId: options.clerkId },
        { email: options.email },
      ],
    },
  });

  if (user) {
    user = await db.user.update({
      where: {
        id: user.id,
      },
      data: {
        clerkId: options.clerkId,
        email: options.email,
        name: options.name ?? user.name,
        avatar: options.avatar ?? user.avatar,
        company: options.company ?? user.company,
      },
    });
  } else {
    user = await db.user.create({
      data: {
        clerkId: options.clerkId,
        email: options.email,
        name: options.name ?? null,
        avatar: options.avatar ?? null,
        company: options.company ?? null,
        role: "lawyer",
        plan: "free",
      },
    });

    await db.settings
      .create({
        data: {
          userId: user.id,
        },
      })
      .catch((error) => {
        console.error("Failed to create user settings:", error);
      });
  }

  return {
    id: user.id,
    email: user.email,
    name: user.name,
    avatar: user.avatar,
    role: user.role,
    company: user.company,
    plan: user.plan,
    clerkId: user.clerkId,
  };
}

async function getCurrentUserFromClerk(): Promise<SessionUser | null> {
  if (!isClerkEnabled) {
    return null;
  }

  try {
    const { auth, currentUser } = await import("@clerk/nextjs/server");

    const session = await auth();

    if (!session.userId) {
      return null;
    }

    const clerkUser = await currentUser();

    if (!clerkUser) {
      return null;
    }

    const email =
      clerkUser.primaryEmailAddress?.emailAddress ??
      clerkUser.emailAddresses?.[0]?.emailAddress ??
      "";

    if (!email) {
      console.error("The Clerk user does not have an email address.");
      return null;
    }

    const name = clerkUser.firstName
      ? `${clerkUser.firstName} ${clerkUser.lastName ?? ""}`.trim()
      : clerkUser.username ?? null;

    return await syncClerkUser({
      clerkId: clerkUser.id,
      email,
      name,
      avatar: clerkUser.imageUrl ?? null,
    });
  } catch (error) {
    console.error("Clerk user synchronization failed:", error);
    return null;
  }
}

async function getCurrentUserFromCookie(): Promise<SessionUser | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE)?.value;

    if (!token) {
      return null;
    }

    const session = verifyToken(token);

    if (!session) {
      return null;
    }

    const user = await db.user.findUnique({
      where: {
        id: session.userId,
      },
    });

    if (!user) {
      return null;
    }

    return {
      id: user.id,
      email: user.email,
      name: user.name,
      avatar: user.avatar,
      role: user.role,
      company: user.company,
      plan: user.plan,
      clerkId: user.clerkId,
    };
  } catch (error) {
    console.error("Legacy session authentication failed:", error);
    return null;
  }
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  const clerkUser = await getCurrentUserFromClerk();

  if (clerkUser) {
    return clerkUser;
  }

  return await getCurrentUserFromCookie();
}

export async function requireUser(): Promise<SessionUser> {
  const user = await getCurrentUser();

  if (!user) {
    throw new Error("Unauthorized");
  }

  return user;
}

export async function destroySession() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
}

export { SESSION_COOKIE };