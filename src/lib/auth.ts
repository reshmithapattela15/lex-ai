import { db } from "@/lib/db";
import { cookies } from "next/headers";
import { randomUUID, createHmac } from "crypto";

export interface SessionUser {
  id: string;
  email: string;
  name: string | null;
  avatar: string | null;
  role: string;
  company: string | null;
  plan: string;
}

const SESSION_COOKIE = "lexai_session";
const SECRET = "lexai_secret_key_2024_production";

// Stateless session token: base64(userId:expires:signature)
export async function createSession(userId: string): Promise<string> {
  const expires = Date.now() + 1000 * 60 * 60 * 24 * 7; // 7 days
  const payload = `${userId}:${expires}`;
  const signature = createHmac("sha256", SECRET).update(payload).digest("hex");
  const token = Buffer.from(`${payload}:${signature}`).toString("base64");
  return token;
}

function verifyToken(token: string): { userId: string; expires: number } | null {
  try {
    const decoded = Buffer.from(token, "base64").toString("utf-8");
    const parts = decoded.split(":");
    if (parts.length !== 3) return null;
    const userId = parts[0];
    const expires = parseInt(parts[1]);
    const signature = parts[2];

    if (expires < Date.now()) return null;

    const payload = `${userId}:${expires}`;
    const expectedSig = createHmac("sha256", SECRET).update(payload).digest("hex");

    if (signature !== expectedSig) return null;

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
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export async function verifyPassword(
  password: string,
  hashed: string
): Promise<boolean> {
  const computed = await hashPassword(password);
  return computed === hashed;
}

export async function setSessionCookie(token: string) {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: false,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE)?.value;
    if (!token) return null;

    const session = verifyToken(token);
    if (!session) return null;

    const user = await db.user.findUnique({
      where: { id: session.userId },
    });

    if (!user) return null;

    return {
      id: user.id,
      email: user.email,
      name: user.name,
      avatar: user.avatar,
      role: user.role,
      company: user.company,
      plan: user.plan,
    };
  } catch {
    return null;
  }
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
